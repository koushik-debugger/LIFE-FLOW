from datetime import datetime
# pyrefly: ignore [missing-import]
from werkzeug.security import generate_password_hash, check_password_hash
# pyrefly: ignore [missing-import]
from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()

class User(db.Model):
    __tablename__ = 'users'

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    phone = db.Column(db.String(20), unique=True, index=True, nullable=False)
    password_hash = db.Column(db.String(256), nullable=False)
    blood_group = db.Column(db.String(10), nullable=True)
    reset_code = db.Column(db.String(10), nullable=True)
    reset_code_expires = db.Column(db.DateTime, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def set_password(self, password):
        self.password_hash = generate_password_hash(password)

    def check_password(self, password):
        return check_password_hash(self.password_hash, password)

    def to_dict(self):
        created_str = self.created_at.strftime('%Y-%m-%d %H:%M') if self.created_at else datetime.utcnow().strftime('%Y-%m-%d %H:%M')
        return {
            'id': self.id,
            'name': self.name,
            'phone': self.phone,
            'blood_group': self.blood_group,
            'created_at': created_str
        }

class Donor(db.Model):
    __tablename__ = 'donors'
    
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    blood_group = db.Column(db.String(10), nullable=False)
    phone = db.Column(db.String(20), nullable=False)
    email = db.Column(db.String(120), nullable=True)
    address = db.Column(db.String(200), nullable=False)
    latitude = db.Column(db.Float, nullable=False)
    longitude = db.Column(db.Float, nullable=False)
    is_available = db.Column(db.Boolean, default=True)
    photo_url = db.Column(db.String(500), nullable=True)
    medical_cert_url = db.Column(db.String(500), nullable=True)
    total_donations = db.Column(db.Integer, default=0)
    last_donation_date = db.Column(db.String(20), nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        created_str = self.created_at.strftime('%Y-%m-%d %H:%M') if self.created_at else datetime.utcnow().strftime('%Y-%m-%d %H:%M')
        return {
            'id': self.id,
            'name': self.name,
            'blood_group': self.blood_group,
            'phone': self.phone,
            'email': self.email,
            'address': self.address,
            'latitude': self.latitude,
            'longitude': self.longitude,
            'is_available': self.is_available,
            'photo_url': self.photo_url or 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80',
            'medical_cert_url': self.medical_cert_url,
            'total_donations': self.total_donations or 0,
            'last_donation_date': self.last_donation_date or 'Never',
            'created_at': created_str
        }

class BloodRequest(db.Model):
    __tablename__ = 'blood_requests'
    
    id = db.Column(db.Integer, primary_key=True)
    patient_name = db.Column(db.String(100), nullable=False)
    blood_group = db.Column(db.String(10), nullable=False)
    units_needed = db.Column(db.Integer, default=1)
    hospital_name = db.Column(db.String(150), nullable=False)
    address = db.Column(db.String(200), nullable=False)
    latitude = db.Column(db.Float, nullable=False)
    longitude = db.Column(db.Float, nullable=False)
    urgency = db.Column(db.String(20), default='Urgent') # Critical, Urgent, Standard
    contact_phone = db.Column(db.String(20), nullable=False)
    additional_notes = db.Column(db.Text, nullable=True)
    status = db.Column(db.String(20), default='Open') # Open, Fulfilled, Cancelled
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        created_str = self.created_at.strftime('%Y-%m-%d %H:%M') if self.created_at else datetime.utcnow().strftime('%Y-%m-%d %H:%M')
        return {
            'id': self.id,
            'patient_name': self.patient_name,
            'blood_group': self.blood_group,
            'units_needed': self.units_needed,
            'hospital_name': self.hospital_name,
            'address': self.address,
            'latitude': self.latitude,
            'longitude': self.longitude,
            'urgency': self.urgency,
            'contact_phone': self.contact_phone,
            'additional_notes': self.additional_notes,
            'status': self.status,
            'created_at': created_str
        }

class Notification(db.Model):
    __tablename__ = 'notifications'
    
    id = db.Column(db.Integer, primary_key=True)
    donor_id = db.Column(db.Integer, db.ForeignKey('donors.id'), nullable=True)
    title = db.Column(db.String(150), nullable=False)
    message = db.Column(db.Text, nullable=False)
    blood_group = db.Column(db.String(10), nullable=True)
    request_id = db.Column(db.Integer, db.ForeignKey('blood_requests.id'), nullable=True)
    is_read = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        created_str = self.created_at.strftime('%Y-%m-%d %H:%M:%S') if self.created_at else datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S')
        return {
            'id': self.id,
            'donor_id': self.donor_id,
            'title': self.title,
            'message': self.message,
            'blood_group': self.blood_group,
            'request_id': self.request_id,
            'is_read': self.is_read,
            'created_at': created_str
        }

class SystemSetting(db.Model):
    __tablename__ = 'system_settings'
    
    key = db.Column(db.String(50), primary_key=True)
    value = db.Column(db.Text, nullable=True)

