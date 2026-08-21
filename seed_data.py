from app import app, db
from models import User, Donor, BloodRequest, Notification, SystemSetting
from datetime import datetime, timedelta

def seed_database():
    with app.app_context():
        db.drop_all()
        db.create_all()
        print("Database schema initialized for India Region.")

        # Initial User Accounts
        initial_users = [
            {
                "name": "Aarav Sharma",
                "phone": "+91 98765 43210",
                "password": "password123",
                "blood_group": "O-"
            },
            {
                "name": "Priya Patel",
                "phone": "+91 98123 45678",
                "password": "password123",
                "blood_group": "A+"
            }
        ]

        for udata in initial_users:
            u = User(
                name=udata["name"],
                phone=udata["phone"],
                blood_group=udata["blood_group"]
            )
            u.set_password(udata["password"])
            db.session.add(u)
        db.session.commit()
        print("Seeded user accounts.")

        # Initial Donors across India
        donors_data = [
            {
                "name": "Aarav Sharma",
                "blood_group": "O-",
                "phone": "+91 98765 43210",
                "email": "aarav.sharma@example.com",
                "address": "Green Park, New Delhi",
                "latitude": 28.5582,
                "longitude": 77.2060,
                "is_available": True,
                "photo_url": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80",
                "total_donations": 8,
                "last_donation_date": "2026-03-15"
            },
            {
                "name": "Priya Patel",
                "blood_group": "A+",
                "phone": "+91 98123 45678",
                "email": "priya.patel@example.com",
                "address": "Bandra West, Mumbai",
                "latitude": 19.0512,
                "longitude": 72.8286,
                "is_available": True,
                "photo_url": "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=200&q=80",
                "total_donations": 12,
                "last_donation_date": "2026-04-10"
            },
            {
                "name": "Rahul Verma",
                "blood_group": "B+",
                "phone": "+91 97654 32109",
                "email": "rahul.verma@example.com",
                "address": "Indiranagar, Bengaluru",
                "latitude": 12.9784,
                "longitude": 77.6408,
                "is_available": True,
                "photo_url": "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80",
                "total_donations": 5,
                "last_donation_date": "2026-05-01"
            },
            {
                "name": "Ananya Reddy",
                "blood_group": "AB+",
                "phone": "+91 96543 21098",
                "email": "ananya.reddy@example.com",
                "address": "Jubilee Hills, Hyderabad",
                "latitude": 17.4319,
                "longitude": 78.4073,
                "is_available": True,
                "photo_url": "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80",
                "total_donations": 14,
                "last_donation_date": "2026-01-20"
            },
            {
                "name": "Karthik Iyer",
                "blood_group": "O+",
                "phone": "+91 95432 10987",
                "email": "karthik.iyer@example.com",
                "address": "Adyar, Chennai",
                "latitude": 13.0012,
                "longitude": 80.2565,
                "is_available": True,
                "photo_url": "https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=200&q=80",
                "total_donations": 6,
                "last_donation_date": "2026-06-18"
            },
            {
                "name": "Subhash Bose",
                "blood_group": "A-",
                "phone": "+91 94321 09876",
                "email": "subhash.bose@example.com",
                "address": "Salt Lake Sector 5, Kolkata",
                "latitude": 22.5867,
                "longitude": 88.4171,
                "is_available": False,
                "photo_url": "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=200&q=80",
                "total_donations": 3,
                "last_donation_date": "2026-07-02"
            },
            {
                "name": "Rohan Kulkarni",
                "blood_group": "AB-",
                "phone": "+91 93210 98765",
                "email": "rohan.k@example.com",
                "address": "Kothrud, Pune",
                "latitude": 18.5074,
                "longitude": 73.8340,
                "is_available": True,
                "photo_url": "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=200&q=80",
                "total_donations": 9,
                "last_donation_date": "2026-02-14"
            },
            {
                "name": "Devang Mehta",
                "blood_group": "B-",
                "phone": "+91 92109 87654",
                "email": "devang.mehta@example.com",
                "address": "SG Highway, Ahmedabad",
                "latitude": 23.0560,
                "longitude": 72.5255,
                "is_available": True,
                "photo_url": "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=200&q=80",
                "total_donations": 11,
                "last_donation_date": "2026-05-30"
            }
        ]

        donors_instances = []
        for d in donors_data:
            donor = Donor(**d)
            db.session.add(donor)
            donors_instances.append(donor)
        db.session.commit()
        print(f"Created {len(donors_instances)} Indian donors.")

        # Initial Urgent Blood Requests in India
        requests_data = [
            {
                "patient_name": "Rajesh Kumar",
                "blood_group": "O-",
                "units_needed": 2,
                "hospital_name": "AIIMS Trauma Center, New Delhi",
                "address": "Sri Aurobindo Marg, Ansari Nagar, New Delhi",
                "latitude": 28.5672,
                "longitude": 77.2100,
                "urgency": "Critical",
                "contact_phone": "+91 91100 11223",
                "additional_notes": "Emergency surgery patient. Universal donor O- urgently needed within 3 hours.",
                "status": "Open"
            },
            {
                "patient_name": "Kavita Sundaram",
                "blood_group": "A+",
                "units_needed": 1,
                "hospital_name": "Lilavati Hospital & Research Centre",
                "address": "A-791, Bandra Reclamation, Bandra West, Mumbai",
                "latitude": 19.0512,
                "longitude": 72.8286,
                "urgency": "Urgent",
                "contact_phone": "+91 91100 33445",
                "additional_notes": "Post-chemotherapy transfusion required by tomorrow morning.",
                "status": "Open"
            },
            {
                "patient_name": "Vikram Singh",
                "blood_group": "B+",
                "units_needed": 3,
                "hospital_name": "Apollo Hospitals, Jubilee Hills",
                "address": "Road No. 72, Jubilee Hills, Hyderabad",
                "latitude": 17.4319,
                "longitude": 78.4073,
                "urgency": "Standard",
                "contact_phone": "+91 91100 55667",
                "additional_notes": "Scheduled hip replacement procedure donor backup.",
                "status": "Fulfilled"
            }
        ]

        requests_instances = []
        for r in requests_data:
            req = BloodRequest(**r)
            db.session.add(req)
            requests_instances.append(req)
        db.session.commit()
        print(f"Created {len(requests_instances)} Indian blood requests.")

        # Initial Notifications
        notifications_data = [
            {
                "donor_id": donors_instances[0].id,
                "title": "🚨 CRITICAL: O- Blood Needed Urgently in Delhi!",
                "message": "Rajesh Kumar requires 2 units of O- blood at AIIMS Trauma Center, New Delhi.",
                "blood_group": "O-",
                "request_id": requests_instances[0].id,
                "is_read": False
            },
            {
                "donor_id": donors_instances[1].id,
                "title": "🩸 Urgent Request: A+ Blood in Mumbai",
                "message": "Kavita Sundaram needs 1 unit of A+ blood at Lilavati Hospital, Mumbai.",
                "blood_group": "A+",
                "request_id": requests_instances[1].id,
                "is_read": False
            },
            {
                "donor_id": None,
                "title": "🎉 India Donor Network Reached Milestone!",
                "message": "LifeFlow India community has reached 1,500 successful blood donations. Thank you voluntary donors!",
                "blood_group": None,
                "request_id": None,
                "is_read": True
            }
        ]

        for n in notifications_data:
            notif = Notification(**n)
            db.session.add(notif)
        db.session.commit()
        print("Initial notifications created successfully.")

if __name__ == '__main__':
    seed_database()
