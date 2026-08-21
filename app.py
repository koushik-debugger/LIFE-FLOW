import io
import math
import os
import random
import re
from datetime import datetime, timedelta
import qrcode
from flask import Flask, render_template, request, jsonify, send_file, session
from flask_cors import CORS
from config import Config
from models import db, User, Donor, BloodRequest, Notification, SystemSetting

app = Flask(__name__)
app.config.from_object(Config)
CORS(app, supports_credentials=True)

db.init_app(app)

def normalize_phone(phone):
    if not phone:
        return ""
    # Strip spaces, dashes, brackets, plus signs for uniform comparison
    cleaned = re.sub(r'[\s\-\(\)\+]', '', str(phone).strip())
    return cleaned

def haversine_distance(lat1, lon1, lat2, lon2):
    """Calculate distance in kilometers between two points using Haversine formula"""
    R = 6371.0 # Earth radius in km
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = (math.sin(dlat / 2.0) ** 2 +
         math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) *
         math.sin(dlon / 2.0) ** 2)
    a = min(1.0, max(0.0, a)) # Clamp to avoid domain error in math.sqrt
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return R * c

# Blood Compatibility Rules
COMPATIBILITY_MAP = {
    'A+': ['A+', 'AB+'],
    'A-': ['A+', 'A-', 'AB+', 'AB-'],
    'B+': ['B+', 'AB+'],
    'B-': ['B+', 'B-', 'AB+', 'AB-'],
    'AB+': ['AB+'],
    'AB-': ['AB+', 'AB-'],
    'O+': ['O+', 'A+', 'B+', 'AB+'],
    'O-': ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] # Universal donor
}

def get_setting(key, default_val=''):
    setting = db.session.get(SystemSetting, key)
    if setting and setting.value:
        return setting.value
    return os.getenv(key, default_val)

def set_setting(key, val):
    setting = db.session.get(SystemSetting, key)
    if not setting:
        setting = SystemSetting(key=key, value=val)
        db.session.add(setting)
    else:
        setting.value = val
    db.session.commit()
    app.config[key] = val

# --- Routes ---

@app.route('/')
def index():
    # Sync SystemSetting entries into app.config for template rendering
    try:
        settings = SystemSetting.query.all()
        for s in settings:
            if s.key and s.value:
                app.config[s.key] = s.value
    except Exception:
        pass
    return render_template('index.html')

@app.route('/login')
def login_page():
    return render_template('login.html')

# --- Authentication APIs ---

@app.route('/api/auth/register', methods=['POST'])
def auth_register():
    data = request.get_json() or {}
    name = str(data.get('name', '')).strip()
    phone_raw = str(data.get('phone', '')).strip()
    password = str(data.get('password', '')).strip()
    blood_group = str(data.get('blood_group', '')).strip().upper()

    if not name or not phone_raw or not password:
        return jsonify({'error': 'Name, phone number, and password are required.'}), 400

    if len(password) < 6:
        return jsonify({'error': 'Password must be at least 6 characters long.'}), 400

    clean_phone = normalize_phone(phone_raw)
    if not clean_phone:
        return jsonify({'error': 'Invalid phone number format.'}), 400

    # Check if user already exists
    users = User.query.all()
    for u in users:
        if normalize_phone(u.phone) == clean_phone:
            return jsonify({'error': 'An account with this phone number already exists.'}), 409

    user = User(
        name=name,
        phone=phone_raw,
        blood_group=blood_group or None
    )
    user.set_password(password)
    db.session.add(user)
    db.session.commit()

    session['user_id'] = user.id
    return jsonify({
        'status': 'success',
        'message': 'Account registered successfully.',
        'user': user.to_dict()
    }), 201

@app.route('/api/auth/login', methods=['POST'])
def auth_login():
    data = request.get_json() or {}
    phone_raw = str(data.get('phone', '')).strip()
    password = str(data.get('password', '')).strip()

    if not phone_raw or not password:
        return jsonify({'error': 'Phone number and password are required.'}), 400

    clean_phone = normalize_phone(phone_raw)
    
    users = User.query.all()
    target_user = None
    for u in users:
        if normalize_phone(u.phone) == clean_phone:
            target_user = u
            break

    if not target_user or not target_user.check_password(password):
        return jsonify({'error': 'Invalid phone number or password.'}), 401

    session['user_id'] = target_user.id
    return jsonify({
        'status': 'success',
        'message': 'Logged in successfully.',
        'user': target_user.to_dict()
    })

@app.route('/api/auth/forgot-password', methods=['POST'])
def auth_forgot_password():
    data = request.get_json() or {}
    phone_raw = str(data.get('phone', '')).strip()

    if not phone_raw:
        return jsonify({'error': 'Phone number is required.'}), 400

    clean_phone = normalize_phone(phone_raw)
    users = User.query.all()
    target_user = None
    for u in users:
        if normalize_phone(u.phone) == clean_phone:
            target_user = u
            break

    if not target_user:
        return jsonify({'error': 'No account found registered with this phone number.'}), 404

    # Generate 6-digit OTP code
    otp_code = f"{random.randint(100000, 999999)}"
    target_user.reset_code = otp_code
    target_user.reset_code_expires = datetime.utcnow() + timedelta(minutes=15)
    db.session.commit()

    return jsonify({
        'status': 'success',
        'message': f'Verification OTP code sent to {target_user.phone}',
        'reset_code': otp_code
    })

@app.route('/api/auth/reset-password', methods=['POST'])
def auth_reset_password():
    data = request.get_json() or {}
    phone_raw = str(data.get('phone', '')).strip()
    code = str(data.get('code', '')).strip()
    new_password = str(data.get('new_password', '')).strip()

    if not phone_raw or not code or not new_password:
        return jsonify({'error': 'Phone number, verification code, and new password are required.'}), 400

    if len(new_password) < 6:
        return jsonify({'error': 'New password must be at least 6 characters long.'}), 400

    clean_phone = normalize_phone(phone_raw)
    users = User.query.all()
    target_user = None
    for u in users:
        if normalize_phone(u.phone) == clean_phone:
            target_user = u
            break

    if not target_user or not target_user.reset_code or target_user.reset_code != code:
        return jsonify({'error': 'Invalid verification code.'}), 400

    if target_user.reset_code_expires and target_user.reset_code_expires < datetime.utcnow():
        return jsonify({'error': 'Verification code has expired. Please request a new code.'}), 400

    target_user.set_password(new_password)
    target_user.reset_code = None
    target_user.reset_code_expires = None
    db.session.commit()

    return jsonify({
        'status': 'success',
        'message': 'Password has been reset successfully! You can now log in.'
    })

@app.route('/api/auth/me', methods=['GET'])
def auth_me():
    user_id = session.get('user_id')
    if not user_id:
        return jsonify({'user': None})

    user = db.session.get(User, user_id)
    if not user:
        session.pop('user_id', None)
        return jsonify({'user': None})

    return jsonify({'user': user.to_dict()})

@app.route('/api/auth/logout', methods=['POST'])
def auth_logout():
    session.pop('user_id', None)
    return jsonify({'status': 'success', 'message': 'Logged out successfully.'})

@app.route('/api/config', methods=['GET'])
def get_config():
    gmaps_key = get_setting('GOOGLE_MAPS_API_KEY', app.config.get('GOOGLE_MAPS_API_KEY', ''))
    firebase_config = {
        'apiKey': get_setting('FIREBASE_API_KEY', app.config.get('FIREBASE_API_KEY', '')),
        'authDomain': get_setting('FIREBASE_AUTH_DOMAIN', app.config.get('FIREBASE_AUTH_DOMAIN', '')),
        'projectId': get_setting('FIREBASE_PROJECT_ID', app.config.get('FIREBASE_PROJECT_ID', '')),
        'storageBucket': get_setting('FIREBASE_STORAGE_BUCKET', app.config.get('FIREBASE_STORAGE_BUCKET', '')),
        'messagingSenderId': get_setting('FIREBASE_MESSAGING_SENDER_ID', app.config.get('FIREBASE_MESSAGING_SENDER_ID', '')),
        'appId': get_setting('FIREBASE_APP_ID', app.config.get('FIREBASE_APP_ID', ''))
    }
    return jsonify({
        'google_maps_api_key': gmaps_key,
        'firebase_config': firebase_config
    })

@app.route('/api/config', methods=['POST'])
def update_config():
    data = request.get_json() or {}
    if 'google_maps_api_key' in data and data['google_maps_api_key'] is not None:
        set_setting('GOOGLE_MAPS_API_KEY', str(data['google_maps_api_key']).strip())
    
    fb = data.get('firebase_config', {})
    if isinstance(fb, dict):
        for key_name in ['apiKey', 'authDomain', 'projectId', 'storageBucket', 'messagingSenderId', 'appId']:
            if key_name in fb and fb[key_name] is not None:
                env_key = f"FIREBASE_{key_name.upper().replace('APIKEY', 'API_KEY').replace('AUTHDOMAIN', 'AUTH_DOMAIN').replace('PROJECTID', 'PROJECT_ID').replace('STORAGEBUCKET', 'STORAGE_BUCKET').replace('MESSAGINGSENDERID', 'MESSAGING_SENDER_ID').replace('APPID', 'APP_ID')}"
                set_setting(env_key, str(fb[key_name]).strip())

    return jsonify({'status': 'success', 'message': 'Configuration updated successfully'})

@app.route('/api/stats', methods=['GET'])
def get_stats():
    total_donors = Donor.query.count()
    available_donors = Donor.query.filter_by(is_available=True).count()
    open_requests = BloodRequest.query.filter_by(status='Open').count()
    fulfilled_requests = BloodRequest.query.filter_by(status='Fulfilled').count()
    total_donations_count = db.session.query(db.func.sum(Donor.total_donations)).scalar() or 0
    
    return jsonify({
        'total_donors': total_donors,
        'available_donors': available_donors,
        'open_requests': open_requests,
        'lives_saved': fulfilled_requests + total_donations_count
    })

@app.route('/api/donors', methods=['GET'])
def list_donors():
    blood_group = request.args.get('blood_group', '').strip()
    available_only = request.args.get('available_only', 'true').lower() == 'true'
    lat = request.args.get('lat', type=float)
    lng = request.args.get('lng', type=float)
    radius_km = request.args.get('radius', default=50.0, type=float) or 50.0

    query = Donor.query
    if available_only:
        query = query.filter_by(is_available=True)
    if blood_group and blood_group != 'ALL':
        query = query.filter_by(blood_group=blood_group)

    donors = query.all()
    results = []

    for d in donors:
        d_dict = d.to_dict()
        if lat is not None and lng is not None and d.latitude is not None and d.longitude is not None:
            dist = haversine_distance(lat, lng, d.latitude, d.longitude)
            if dist > radius_km:
                continue
            d_dict['distance_km'] = round(dist, 1)
        else:
            d_dict['distance_km'] = None
        results.append(d_dict)

    if lat is not None and lng is not None:
        results.sort(key=lambda x: x['distance_km'] if x['distance_km'] is not None else 999999)

    return jsonify({'donors': results, 'count': len(results)})

@app.route('/api/donors', methods=['POST'])
def register_donor():
    data = request.get_json() or {}
    required_fields = ['name', 'blood_group', 'phone', 'address', 'latitude', 'longitude']
    for f in required_fields:
        if f not in data or data[f] is None:
            return jsonify({'error': f'Missing required field: {f}'}), 400

    try:
        lat = float(data['latitude'])
        lng = float(data['longitude'])
    except (ValueError, TypeError):
        return jsonify({'error': 'Invalid latitude or longitude values'}), 400

    bg = str(data['blood_group']).strip().upper()

    donor = Donor(
        name=str(data['name']).strip(),
        blood_group=bg,
        phone=str(data['phone']).strip(),
        email=str(data.get('email', '')).strip() if data.get('email') else None,
        address=str(data['address']).strip(),
        latitude=lat,
        longitude=lng,
        is_available=bool(data.get('is_available', True)),
        photo_url=data.get('photo_url'),
        medical_cert_url=data.get('medical_cert_url'),
        total_donations=int(data.get('total_donations', 0)),
        last_donation_date=data.get('last_donation_date', 'Never')
    )
    db.session.add(donor)
    db.session.commit()

    return jsonify({'status': 'success', 'donor': donor.to_dict()}), 201

@app.route('/api/donors/<int:donor_id>/status', methods=['PUT'])
def toggle_donor_status(donor_id):
    donor = db.session.get(Donor, donor_id)
    if not donor:
        return jsonify({'error': 'Donor not found'}), 404
    data = request.get_json() or {}
    if 'is_available' in data:
        donor.is_available = bool(data['is_available'])
    else:
        donor.is_available = not donor.is_available
    db.session.commit()
    return jsonify({'status': 'success', 'donor': donor.to_dict()})

@app.route('/api/requests', methods=['GET'])
def list_requests():
    status_filter = request.args.get('status', 'Open')
    query = BloodRequest.query
    if status_filter != 'ALL':
        query = query.filter_by(status=status_filter)
    requests_list = query.order_by(BloodRequest.created_at.desc()).all()
    return jsonify({'requests': [r.to_dict() for r in requests_list]})

@app.route('/api/requests', methods=['POST'])
def create_request():
    data = request.get_json() or {}
    required = ['patient_name', 'blood_group', 'hospital_name', 'address', 'latitude', 'longitude', 'contact_phone']
    for f in required:
        if f not in data or data[f] is None:
            return jsonify({'error': f'Missing required field: {f}'}), 400

    try:
        lat = float(data['latitude'])
        lng = float(data['longitude'])
        units = int(data.get('units_needed', 1))
    except (ValueError, TypeError):
        return jsonify({'error': 'Invalid latitude, longitude or units_needed'}), 400

    bg = str(data['blood_group']).strip().upper()

    blood_req = BloodRequest(
        patient_name=str(data['patient_name']).strip(),
        blood_group=bg,
        units_needed=units,
        hospital_name=str(data['hospital_name']).strip(),
        address=str(data['address']).strip(),
        latitude=lat,
        longitude=lng,
        urgency=str(data.get('urgency', 'Urgent')).strip(),
        contact_phone=str(data['contact_phone']).strip(),
        additional_notes=str(data.get('additional_notes', '')).strip()
    )
    db.session.add(blood_req)
    db.session.commit()

    # TRIGGER REAL-TIME NOTIFICATIONS FOR MATCHING DONORS
    matching_blood_types = [b_type for b_type, recipients in COMPATIBILITY_MAP.items() if blood_req.blood_group in recipients]
    matching_donors = Donor.query.filter(
        Donor.blood_group.in_(matching_blood_types),
        Donor.is_available == True
    ).all()

    notif_count = 0
    for d in matching_donors:
        dist = haversine_distance(blood_req.latitude, blood_req.longitude, d.latitude, d.longitude)
        if dist <= 50.0: # Within 50km radius
            notif = Notification(
                donor_id=d.id,
                title=f"🚨 URGENT: {blood_req.blood_group} Blood Needed!",
                message=f"Urgent request for {blood_req.patient_name} at {blood_req.hospital_name} ({round(dist, 1)}km away). Contact: {blood_req.contact_phone}",
                blood_group=blood_req.blood_group,
                request_id=blood_req.id
            )
            db.session.add(notif)
            notif_count += 1

    # Broadcast notification for global feed
    global_notif = Notification(
        donor_id=None,
        title=f"🩸 Emergency Request: {blood_req.blood_group} ({blood_req.units_needed} Unit(s))",
        message=f"{blood_req.urgency.upper()} request posted for {blood_req.hospital_name}, {blood_req.address}.",
        blood_group=blood_req.blood_group,
        request_id=blood_req.id
    )
    db.session.add(global_notif)
    db.session.commit()

    return jsonify({
        'status': 'success',
        'request': blood_req.to_dict(),
        'notifications_sent': notif_count
    }), 201

@app.route('/api/requests/<int:request_id>/fulfill', methods=['PUT'])
def fulfill_request(request_id):
    req_obj = db.session.get(BloodRequest, request_id)
    if not req_obj:
        return jsonify({'error': 'Request not found'}), 404
    req_obj.status = 'Fulfilled'
    db.session.commit()
    return jsonify({'status': 'success', 'request': req_obj.to_dict()})

@app.route('/api/notifications', methods=['GET'])
def get_notifications():
    donor_id = request.args.get('donor_id', type=int)
    if donor_id:
        notifs = Notification.query.filter(
            (Notification.donor_id == donor_id) | (Notification.donor_id == None)
        ).order_by(Notification.created_at.desc()).limit(30).all()
        unread_count = Notification.query.filter(
            ((Notification.donor_id == donor_id) | (Notification.donor_id == None)),
            Notification.is_read == False
        ).count()
    else:
        notifs = Notification.query.order_by(Notification.created_at.desc()).limit(30).all()
        unread_count = Notification.query.filter_by(is_read=False).count()

    return jsonify({
        'notifications': [n.to_dict() for n in notifs],
        'unread_count': unread_count
    })

@app.route('/api/notifications/<int:notif_id>/read', methods=['PUT'])
def mark_notification_read(notif_id):
    notif = db.session.get(Notification, notif_id)
    if not notif:
        return jsonify({'error': 'Notification not found'}), 404
    notif.is_read = True
    db.session.commit()
    return jsonify({'status': 'success'})

@app.route('/api/notifications/clear-all', methods=['POST'])
def clear_all_notifications():
    Notification.query.update({'is_read': True})
    db.session.commit()
    return jsonify({'status': 'success'})

@app.route('/download/apk')
def download_apk():
    apk_path = os.path.join(app.root_path, 'static', 'lifeflow-app.apk')
    if not os.path.exists(apk_path):
        alt_path = os.path.join(app.root_path, 'android-app', 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk')
        if os.path.exists(alt_path):
            apk_path = alt_path
        else:
            return jsonify({'error': 'APK build in progress. Please try again shortly.'}), 404
    return send_file(apk_path, as_attachment=True, download_name='LifeFlow.apk', mimetype='application/vnd.android.package-archive')

@app.route('/api/qr')
def generate_qr_api():
    target_url = request.args.get('url')
    if not target_url:
        host = request.host
        target_url = f"http://{host}/download/apk"
    
    qr = qrcode.QRCode(
        version=1,
        error_correction=qrcode.constants.ERROR_CORRECT_M,
        box_size=8,
        border=2,
    )
    qr.add_data(target_url)
    qr.make(fit=True)
    
    img = qr.make_image(fill_color="#d90429", back_color="#0b0f19").convert("RGB")
    buf = io.BytesIO()
    img.save(buf, 'PNG')
    buf.seek(0)
    return send_file(buf, mimetype='image/png')

if __name__ == '__main__':
    with app.app_context():
        db.create_all()
    app.run(host='0.0.0.0', port=5000, debug=True)

