from app.database import engine, SessionLocal, Base
from app import models, auth
from datetime import datetime, timedelta
import random

def seed_database():
    print("Resetting database...")
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    
    db = SessionLocal()
    try:
        print("Seeding properties...")
        properties = [
            models.Property(
                title="Skyline Heights Premium Apartment",
                description="Luxurious 2BHK apartment situated on the 18th floor offering stunning panoramic views of the city skyline. Equipped with modular kitchen, private balcony, marble flooring, smart lighting automation, and Italian marble bathrooms.",
                location="Indiranagar, Near Metro Station",
                city="Bangalore",
                price=8500000.0, # 85 Lakhs
                area_sqft=1450.0,
                bedrooms=2,
                bathrooms=2,
                property_type="Apartment",
                amenities="Gym, Swimming Pool, 24/7 Security, Power Backup, Clubhouse, Smart Lock",
                image_url="https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=600&q=80",
                nearby_schools="National Public School, New Horizon School",
                nearby_hospitals="Chinmaya Mission Hospital, Manipal Hospital",
                agent_name="Rajesh Sharma",
                agent_contact="+91 98765 43210",
                purpose="Buy"
            ),
            models.Property(
                title="Emerald Green Meadows Villa",
                description="Sprawling 4 BHK independent luxury villa with private infinity pool, landscaped garden, private elevator, home theatre room, and servant quarters. Situated in a highly secure premium gated community.",
                location="Whitefield, Gated Enclave",
                city="Bangalore",
                price=26000000.0, # 2.6 Crores
                area_sqft=4200.0,
                bedrooms=4,
                bathrooms=5,
                property_type="Villa",
                amenities="Private Pool, Landscape Garden, Home Theatre, Gym, Tennis Court, Solar Backup",
                image_url="https://images.unsplash.com/photo-1613977257363-707ba9348227?auto=format&fit=crop&w=600&q=80",
                nearby_schools="The Deens Academy, Vydehi School",
                nearby_hospitals="Columbia Asia Hospital, Vydehi Hospital",
                agent_name="Ananya Sen",
                agent_contact="+91 98112 23344",
                purpose="Investment",
                expected_appreciation=9.2,
                rental_yield=4.1,
                roi_percentage=13.3,
                investment_score=92.0
            ),
            models.Property(
                title="Blue Horizon Sea View Condo",
                description="Ultra-premium 3 BHK sea-facing condominium in Worli. Modern minimalist architectural design, central air conditioning, floor-to-ceiling glass windows, and a massive wrap-around balcony facing the Arabian Sea.",
                location="Worli Sea Face",
                city="Mumbai",
                price=48000000.0, # 4.8 Crores
                area_sqft=2600.0,
                bedrooms=3,
                bathrooms=3,
                property_type="Apartment",
                amenities="Sea View, Gym, Spa, Concierge, Rooftop Deck, Central AC, High Speed Elevators",
                image_url="https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=600&q=80",
                nearby_schools="DY Patil International School, Sacred Heart School",
                nearby_hospitals="P.D. Hinduja Hospital, Podar Hospital",
                agent_name="Karan Malhotra",
                agent_contact="+91 90044 55667",
                purpose="Buy"
            ),
            models.Property(
                title="CyberCity Highrise Apartment",
                description="Fabulous 3 BHK flat adjacent to the IT corridor. Modern layout, semi-furnished with cupboards, modular kitchen, chimney, geysers in all bathrooms, and 2 dedicated underground parking bays.",
                location="Gachibowli High Tech Zone",
                city="Hyderabad",
                price=9500000.0, # 95 Lakhs
                area_sqft=1750.0,
                bedrooms=3,
                bathrooms=3,
                property_type="Apartment",
                amenities="Gated Community, Club House, Badminton Court, Kids Play Area, Supermarket, Jogging Track",
                image_url="https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=600&q=80",
                nearby_schools="Oakridge International School, Delhi Public School",
                nearby_hospitals="AIG Hospitals, Continental Hospitals",
                agent_name="Sanjay Kumar",
                agent_contact="+91 88888 77777",
                purpose="Rent",
                monthly_rent=45000.0,
                advance_deposit=180000.0,
                lease_duration=11
            )
        ]
        
        # Programmatically generate 296 additional random properties (Min 2 BHK) to reach 300 listings
        cities = ["Chennai", "Coimbatore", "Madurai", "Trichy", "Salem", "Vellore", "Tirunelveli", "Erode", "Bangalore", "Mumbai", "Pune", "Hyderabad", "Delhi"]
        areas = {
            "Chennai": ["Adyar", "T-Nagar", "Velachery", "OMR", "Anna Nagar"],
            "Coimbatore": ["RS Puram", "Gandhipuram", "Peelamedu", "Saibaba Colony", "Saravanampatti"],
            "Madurai": ["KK Nagar", "Anna Nagar", "Tallakulam", "Sellur", "Bypass Road"],
            "Trichy": ["Thillai Nagar", "Cantonment", "Srirangam", "KK Nagar", "Lalgudi"],
            "Salem": ["Fairlands", "Alagapuram", "Meyyanur", "Hasthampatti", "Suramangalam"],
            "Vellore": ["Gandhi Nagar", "Katpadi", "Sathuvachari", "Phase 1", "Thorapadi"],
            "Tirunelveli": ["Palayamkottai", "Vannarpettai", "Melapalayam", "Town", "Junction"],
            "Erode": ["Perundurai", "Gobichettipalayam", "Kasipalayam", "Kollampalayam", "Thindal"],
            "Bangalore": ["Indiranagar", "Whitefield", "Jayanagar", "Koramangala", "HSR Layout"],
            "Mumbai": ["Worli", "Bandra", "Andheri", "Juhu", "Colaba"],
            "Pune": ["Koregaon Park", "Baner", "Kalyani Nagar", "Viman Nagar", "Hinjewadi"],
            "Hyderabad": ["Gachibowli", "Jubilee Hills", "Banjara Hills", "Madhapur", "Kondapur"],
            "Delhi": ["Vasant Kunj", "Saket", "Dwarka", "Karol Bagh", "Connaught Place"]
        }
        
        prop_types = ["Apartment", "Villa"]
        amenities_pool = ["Gym", "Swimming Pool", "24/7 Security", "Power Backup", "Clubhouse", "Smart Lock", "Park", "Metro Proximity", "Solar Panels", "Play Area", "Fast Wi-Fi"]
        schools_pool = ["International Public School", "Heritage Academy", "Oakridge School", "Bishops Academy"]
        hospitals_pool = ["Fortis Hospital", "Apollo Clinic", "Max Healthcare", "Care Hospital"]
        agents_pool = [
            ("Rajesh Sharma", "+91 98765 43210"),
            ("Ananya Sen", "+91 98112 23344"),
            ("Vikram Rao", "+91 99000 88888"),
            ("Pooja Mehta", "+91 97654 12345"),
            ("Sanjay Kumar", "+91 88888 77777"),
            ("Karan Malhotra", "+91 90044 55667"),
            ("Deepa Patel", "+91 91234 56789"),
            ("Rohan Murthy", "+91 92345 67890")
        ]
        
        for i in range(1, 297):
            city = random.choice(cities)
            area = random.choice(areas[city])
            p_type = random.choice(prop_types)
            agent_name, agent_contact = random.choice(agents_pool)
            
            purpose = "Buy"
            if i % 3 == 1:
                purpose = "Rent"
            elif i % 3 == 2:
                purpose = "Investment"
                
            # Initialize purpose-specific metrics to None
            monthly_rent = None
            advance_deposit = None
            lease_duration = None
            expected_appreciation = None
            rental_yield = None
            roi_percentage = None
            investment_score = None
            
            if p_type == "Villa":
                beds = random.choice([3, 4, 5])
                baths = beds + random.choice([0, 1])
                price = round(random.uniform(12000000.0, 45000000.0), -5)
                area_sqft = beds * random.randint(700, 1000)
                amenities = ", ".join(random.sample(amenities_pool, random.randint(4, 7)))
                
                if purpose == "Rent":
                    monthly_rent = round(random.uniform(35000.0, 95000.0), -3)
                    advance_deposit = monthly_rent * random.choice([2, 3, 5])
                    lease_duration = random.choice([11, 12, 24])
                    title = f"Emerald Vista Luxury {beds}BHK Rental Villa #{i}"
                    desc = f"Stunning independent luxury house for rent in prime {area}. Highlights spacious master suite, private backyard garden, modular kitchen, and luxury fittings."
                elif purpose == "Investment":
                    expected_appreciation = round(random.uniform(6.0, 14.0), 1)
                    rental_yield = round(random.uniform(3.0, 5.5), 1)
                    roi_percentage = expected_appreciation + rental_yield
                    investment_score = round(random.uniform(75.0, 96.0), 1)
                    title = f"High-ROI Emerald Vista {beds}BHK Villa #{i}"
                    desc = f"Stunning independent luxury house in prime {area}. Perfect high capital appreciation investment with solid rental yield profiles."
                else:
                    title = f"Emerald Vista Luxury {beds}BHK Villa #{i}"
                    desc = f"Stunning independent luxury house located in prime {area}. Highlights spacious master suite, private backyard garden, modular kitchen, and luxury fittings."
            else: # Apartment
                beds = random.choice([2, 3, 4]) # Min 2 BHK
                baths = beds - random.choice([0, 1])
                price = round(random.uniform(4000000.0, 18000000.0), -4)
                area_sqft = beds * random.randint(500, 700)
                amenities = ", ".join(random.sample(amenities_pool, random.randint(3, 6)))
                
                if purpose == "Rent":
                    monthly_rent = round(random.uniform(15000.0, 45000.0), -3)
                    advance_deposit = monthly_rent * random.choice([2, 3, 5])
                    lease_duration = random.choice([11, 12, 24])
                    title = f"Skyline Heights {beds}BHK Rental Apartment #{i}"
                    desc = f"Exquisite semi-furnished flat for rent in highly sought-after {area}. Close to key business hubs, school options, and metro connections."
                elif purpose == "Investment":
                    expected_appreciation = round(random.uniform(5.0, 12.0), 1)
                    rental_yield = round(random.uniform(3.5, 6.0), 1)
                    roi_percentage = expected_appreciation + rental_yield
                    investment_score = round(random.uniform(70.0, 95.0), 1)
                    title = f"High-Yield Skyline Heights {beds}BHK Apartment #{i}"
                    desc = f"Excellent high-yield apartment in sought-after {area}. Great choice for smart investors looking for steady capital gains."
                else:
                    title = f"Skyline Heights {beds}BHK Apartment #{i}"
                    desc = f"Exquisite semi-furnished apartment situated in highly sought-after {area}. Close to key business hubs, school options, and metro connections."
                
            img_url = random.choice([
                "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=400&q=80",
                "https://images.unsplash.com/photo-1613977257363-707ba9348227?auto=format&fit=crop&w=400&q=80",
                "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=400&q=80",
                "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=400&q=80",
                "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=400&q=80"
            ])
            
            schools = ", ".join(random.sample(schools_pool, 2))
            hospitals = ", ".join(random.sample(hospitals_pool, 2))
            
            new_prop = models.Property(
                title=title,
                description=desc,
                location=f"{area}, near Landmark",
                city=city,
                price=price,
                area_sqft=area_sqft,
                bedrooms=beds,
                bathrooms=baths,
                property_type=p_type,
                amenities=amenities,
                image_url=img_url,
                nearby_schools=schools,
                nearby_hospitals=hospitals,
                agent_name=agent_name,
                agent_contact=agent_contact,
                purpose=purpose,
                monthly_rent=monthly_rent,
                advance_deposit=advance_deposit,
                lease_duration=lease_duration,
                expected_appreciation=expected_appreciation,
                rental_yield=rental_yield,
                roi_percentage=roi_percentage,
                investment_score=investment_score
            )
            properties.append(new_prop)
            
        db.add_all(properties)
        db.commit()
        
        # Query properties to get their auto-assigned IDs
        db_properties = db.query(models.Property).all()
        prop_id_map = {p.title: p.id for p in db_properties}
        
        print("Seeding customers...")
        customers_data = [
            {
                "username": "priya_starter",
                "email": "priya@estateai.com",
                "password": "password123",
                "name": "Priya Sharma",
                "age": 25,
                "income": 900000.0, # 9 Lakhs p.a.
                "budget": 35000.0, # 35,000 monthly rent
                "preferred_city": "Pune",
                "preferred_area": "Koregaon Park",
                "property_type": "Apartment",
                "bedrooms": 1,
                "amenities_required": "Coworking Lounge, Fast Wi-Fi",
                "purpose": "Rent"
            },
            {
                "username": "rahul_family",
                "email": "rahul@estateai.com",
                "password": "password123",
                "name": "Rahul Deshmukh",
                "age": 38,
                "income": 2400000.0, # 24 Lakhs p.a.
                "budget": 9500000.0, # 95 Lakhs
                "preferred_city": "Bangalore",
                "preferred_area": "Indiranagar",
                "property_type": "Apartment",
                "bedrooms": 2,
                "amenities_required": "Gym, Swimming Pool, Clubhouse",
                "purpose": "Buy"
            },
            {
                "username": "roy_investor",
                "email": "roy@estateai.com",
                "password": "password123",
                "name": "Roy Malhotra",
                "age": 52,
                "income": 12000000.0, # 1.2 Crore p.a.
                "budget": 30000000.0, # 3 Crores
                "preferred_city": "Bangalore",
                "preferred_area": "Whitefield",
                "property_type": "Villa",
                "bedrooms": 4,
                "amenities_required": "Private Pool, Landscape Garden, Solar Backup",
                "purpose": "Investment"
            }
        ]
        
        for c_data in customers_data:
            c = models.Customer(
                username=c_data["username"],
                email=c_data["email"],
                password_hash=auth.get_password_hash(c_data["password"]),
                name=c_data["name"],
                age=c_data["age"],
                income=c_data["income"],
                budget=c_data["budget"],
                preferred_city=c_data["preferred_city"],
                preferred_area=c_data["preferred_area"],
                property_type=c_data["property_type"],
                bedrooms=c_data["bedrooms"],
                amenities_required=c_data["amenities_required"],
                purpose=c_data["purpose"]
            )
            db.add(c)
            db.commit()
            db.refresh(c)
            
            # Seeding historical interaction timelines
            base_time = datetime.utcnow() - timedelta(days=4)
            
            # Priya's interactions: interested in Studio Apartment in Pune
            if c.username == "priya_starter":
                pune_apt = next((p for p in db_properties if p.city == "Pune" and p.property_type == "Apartment" and p.purpose == "Rent"), db_properties[0])
                studio_id = pune_apt.id
                interactions = [
                    models.Interaction(customer_id=c.id, property_id=studio_id, interaction_type="view", details="Viewed studio listing", timestamp=base_time),
                    models.Interaction(customer_id=c.id, property_id=studio_id, interaction_type="click", details="Clicked agent contact details", timestamp=base_time + timedelta(hours=3)),
                    models.Interaction(customer_id=c.id, property_id=studio_id, interaction_type="save", details="Saved listing to favorites", timestamp=base_time + timedelta(days=1)),
                    models.Interaction(customer_id=c.id, property_id=studio_id, interaction_type="revisit", details="Opened detail page from wishlist", timestamp=base_time + timedelta(days=2))
                ]
                db.add_all(interactions)
                
            # Rahul's interactions: looking in Bangalore
            elif c.username == "rahul_family":
                apt_id = prop_id_map["Skyline Heights Premium Apartment"]
                interactions = [
                    models.Interaction(customer_id=c.id, property_id=apt_id, interaction_type="view", details="Viewed 2BHK details", timestamp=base_time),
                    models.Interaction(customer_id=c.id, property_id=apt_id, interaction_type="save", details="Saved property", timestamp=base_time + timedelta(hours=6)),
                    models.Interaction(customer_id=c.id, interaction_type="chat", details="Asked: 'What are nearby schools in Indiranagar?'", timestamp=base_time + timedelta(days=1)),
                    models.Interaction(customer_id=c.id, property_id=apt_id, interaction_type="revisit", details="Checked hospitals distance", timestamp=base_time + timedelta(days=2))
                ]
                db.add_all(interactions)
                
            # Roy's interactions: looking at Villa in Whitefield
            elif c.username == "roy_investor":
                villa_id = prop_id_map["Emerald Green Meadows Villa"]
                interactions = [
                    models.Interaction(customer_id=c.id, property_id=villa_id, interaction_type="view", details="Viewed Villa photo carousel", timestamp=base_time),
                    models.Interaction(customer_id=c.id, property_id=villa_id, interaction_type="save", details="Starred premium villa listing", timestamp=base_time + timedelta(days=1)),
                    models.Interaction(customer_id=c.id, interaction_type="chat", details="Asked: 'Can I get high rental yields in Whitefield?'", timestamp=base_time + timedelta(days=2)),
                    models.Interaction(customer_id=c.id, property_id=villa_id, interaction_type="click", details="Expanded developer profile", timestamp=base_time + timedelta(days=3))
                ]
                db.add_all(interactions)
            
            db.commit()
            
            # Run Agent loop to pre-populate logs
            from app.agents import run_agent_loop_for_customer
            run_agent_loop_for_customer(c.id, db)
            
        print("Database successfully seeded!")
    except Exception as e:
        print(f"Error seeding database: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    seed_database()
