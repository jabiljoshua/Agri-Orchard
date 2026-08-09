"""AgriOrchard AI — Location Data Master Hierarchy (State -> District -> Villages)
Contains all 38 Districts of Tamil Nadu and major agricultural districts across India.
"""

LOCATION_DATA = {
    "Tamil Nadu": {
        "Ariyalur": ["Ariyalur", "Udayarpalayam", "Sendurai", "Andimadam", "Thirumanur", "Jayamkondam"],
        "Chengalpattu": ["Chengalpattu", "Madhuranthakam", "Cheyyur", "Tiruporur", "Tambaram", "Thirukalukundram", "Vandalur"],
        "Chennai": ["Ayanavaram", "Ambattur", "Aminjikarai", "Guindy", "Mylapore", "Tondiarpet", "Velachery", "Egmore"],
        "Coimbatore": ["Pollachi", "Mettupalayam", "Sulur", "Annur", "Kinathukadavu", "Karumathampatti", "Perur", "Valparai", "Anaimalai"],
        "Cuddalore": ["Cuddalore", "Chidambaram", "Panruti", "Virudhachalam", "Tittakudi", "Kurinjipadi", "Bhuvanagiri", "Kattumannarkoil", "Srimushnam"],
        "Dharmapuri": ["Dharmapuri", "Harur", "Palacode", "Pennagaram", "Pappireddipatti", "Nallampalli", "Karimangalam", "Kadathur"],
        "Dindigul": ["Dindigul", "Palani", "Kodaikanal", "Oddanchatram", "Nattam", "Nilakottai", "Vedasandur", "Gujjiliamparai", "Attoor"],
        "Erode": ["Erode", "Gobichettipalayam", "Sathyamangalam", "Bhavani", "Perundurai", "Modakurichi", "Kodumudi", "Thalavadi", "Anthiyur"],
        "Kallakurichi": ["Kallakurichi", "Sankarapuram", "Chinnasalem", "Tirukoilur", "Ulundurpet", "Kalvarayan Hills"],
        "Kanchipuram": ["Kanchipuram", "Sriperumbudur", "Uthiramerur", "Walajabad", "Kundrathur"],
        "Kanyakumari": ["Nagercoil", "Thuckalay", "Padmanabhapuram", "Agastheeswaram", "Kalkulam", "Vilavancode", "Killiyoor"],
        "Karur": ["Karur", "Aravakurichi", "Kulithalai", "Krishnarayapuram", "Manmangalam", "Kadavur"],
        "Krishnagiri": ["Krishnagiri", "Hosur", "Denkanikottai", "Pochampalli", "Uthangarai", "Bargur", "Shoolagiri", "Anchetti"],
        "Madurai": ["Madurai North", "Madurai South", "Melur", "Vadipatti", "Usilampatti", "Thirumangalam", "T.Kallupatti", "Alanganallur", "Peraiyur", "Thiruparankundram"],
        "Mayiladuthurai": ["Mayiladuthurai", "Sirkali", "Tharangambadi", "Kuthalam"],
        "Nagapattinam": ["Nagapattinam", "Kilvelur", "Vedaranyam", "Thirukkuvalai"],
        "Namakkal": ["Namakkal", "Rasipuram", "Tiruchengodu", "Paramathi Velur", "Kolli Hills", "Senthamangalam", "Komarapalayam"],
        "Nilgiris": ["Udhagamandalam (Ooty)", "Coonoor", "Kotagiri", "Gudalur", "Pandalur", "Manjoor"],
        "Perambalur": ["Perambalur", "Kunnam", "Veppanthattai", "Alathur"],
        "Pudukkottai": ["Pudukkottai", "Aranthangi", "Alangudi", "Gandarvakottai", "Iluppur", "Karambakudi", "Kulathur", "Manamelkudi", "Ponnamaravathi", "Thirumayam"],
        "Ramanathapuram": ["Ramanathapuram", "Rameswaram", "Paramakudi", "Tiruvadanai", "Mudukulathur", "Kadaladi", "Kamuthi", "Rajasingamangalam"],
        "Ranipet": ["Ranipet", "Walajah", "Arcot", "Arakkonam", "Nemili", "Sholinghur"],
        "Salem": ["Salem", "Attur", "Mecheri", "Omalur", "Sankari", "Yercaud", "Gangavalli", "Valapady", "Mettur", "Edappadi", "Thalaivasal"],
        "Sivaganga": ["Sivaganga", "Karaikudi", "Devakottai", "Manamadurai", "Ilayangudi", "Kalayarkoil", "Tirupathur", "Singampunari"],
        "Tenkasi": ["Tenkasi", "Sankarankovil", "Kadayanallur", "Shenkottai", "Alangulam", "Thiruvenkatam", "Vickramasingapuram"],
        "Thanjavur": ["Thanjavur", "Kumbakonam", "Papanasam", "Pattukkottai", "Orathanadu", "Thiruvaiyaru", "Peravurani", "Thiruvidaimarudur"],
        "Theni": ["Theni", "Periyakulam", "Bodinayakanur", "Uthamapalayam", "Andipatti", "Cumbum"],
        "Thoothukudi": ["Thoothukudi", "Tiruchendur", "Kovilpatti", "Ottapidaram", "Ettayapuram", "Sathankulam", "Vilathikulam", "Srivaikuntam"],
        "Tiruchirappalli": ["Tiruchirappalli", "Lalgudi", "Musiri", "Manapparai", "Thottiyam", "Thuraiyur", "Srirangam", "Marungapuri"],
        "Tirunelveli": ["Tirunelveli", "Palayamkottai", "Ambasamudram", "Nanguneri", "Radhapuram", "Cheranmahadevi", "Manur"],
        "Tirupathur": ["Tirupathur", "Vaniyambadi", "Ambur", "Natrampalli"],
        "Tiruppur": ["Tiruppur", "Avinashi", "Dharapuram", "Kangeyam", "Madathukulam", "Palladam", "Udumalaipettai"],
        "Tiruvallur": ["Tiruvallur", "Avadi", "Ponneri", "Gummidipoondi", "Tirutani", "Uthukkottai", "Poomallee", "R K Pet"],
        "Tiruvannamalai": ["Tiruvannamalai", "Arani", "Cheyyar", "Chengam", "Polur", "Vandavasi", "Jamunamarathoor", "Kalasapakkam", "Kilpennathur"],
        "Tiruvarur": ["Tiruvarur", "Mannargudi", "Thiruthuraipoondi", "Nannilam", "Needamangalam", "Kodavasal", "Valangaiman"],
        "Vellore": ["Vellore", "Gudiyatham", "Katpadi", "Anaicut", "K V Kuppam", "Pernambut"],
        "Viluppuram": ["Viluppuram", "Tindivanam", "Gingee", "Vanur", "Vikkravandi", "Kandamangalam", "Marakkanam"],
        "Virudhunagar": ["Virudhunagar", "Sivakasi", "Sathur", "Rajapalayam", "Aruppukottai", "Srivilliputhur", "Kariapatti", "Tiruchuli", "Vembakottai"],
    },
    "Maharashtra": {
        "Nashik": ["Pimpalgaon Baswant", "Ozar", "Chandwad", "Sinnar", "Niphad", "Dindori", "Yeola", "Kalwan", "Trimbak"],
        "Pune": ["Moshi", "Narayangaon", "Baramati", "Shirur", "Junnar", "Manchar", "Indapur", "Khed", "Bhor"],
        "Nagpur": ["Kalameshwar", "Katol", "Saoner", "Umred", "Ramtek", "Narkhed", "Hingna", "Mouda"],
        "Solapur": ["Pandharpur", "Sangola", "Barshi", "Malshiras", "Akkalkot", "Karmala", "Mohol"],
        "Jalgaon": ["Raver", "Yawal", "Chopda", "Bhadgaon", "Jamner", "Erandol", "Amalner"],
        "Satara": ["Karad", "Wai", "Phaltan", "Koregaon", "Mahabaleshwar", "Khatav"],
        "Ahmednagar": ["Rahuri", "Sangamner", "Shrirampur", "Kopargaon", "Akole", "Nevasa"],
    },
    "Karnataka": {
        "Shimoga": ["Sagar", "Tirthahalli", "Bhadravathi", "Shikaripura", "Soraba", "Hosanagara"],
        "Chikmagalur": ["Kadur", "Tarikere", "Mudigere", "Koppa", "Narasimharajapura", "Sringeri"],
        "Bijapur": ["Indi", "Sindgi", "Basavana Bagewadi", "Muddebihal", "Talikota"],
        "Kolar": ["Bangarapet", "Malur", "Mulbagal", "Srinivasapur", "Kolar Gold Fields"],
        "Belgaum": ["Chikodi", "Gokak", "Athani", "Bailhongal", "Hukkeri", "Khanapur", "Raibag"],
        "Mandya": ["Maddur", "Malavalli", "Pandavapura", "Srirangapatna", "Nagamangala", "Krishnarajpet"],
    },
    "Uttar Pradesh": {
        "Varanasi": ["Sewapuri", "Araziline", "Pindra", "Kashi Vidyapeeth", "Baragaon", "Cholapur"],
        "Lucknow": ["Bakshi Ka Talab", "Malihabad", "Mohanlalganj", "Gosainganj", "Chinhat", "Sarojini Nagar"],
        "Agra": ["Bichpuri", "Etmadpur", "Fatehabad", "Kheragarh", "Jagner", "Akola", "Bah"],
        "Kanpur": ["Kalyanpur", "Bilhour", "Ghatampur", "Sarsaul", "Choujepur", "Patara"],
        "Allahabad": ["Phulpur", "Handia", "Karchana", "Meja", "Soraon", "Mauaima", "Holagarh"],
        "Bareilly": ["Bithiri Chainpur", "Bhadpura", "Nawabganj", "Faridpur", "Kyara", "Baheri"],
    },
    "Andhra Pradesh": {
        "Anantapur": ["Dharmavaram", "Kadiri", "Penukonda", "Hindupur", "Rayadurg", "Tadpatri", "Guntakal"],
        "Chittoor": ["Madanapalle", "Palamaner", "Punganur", "Nagari", "Puttoor", "Pileru", "Srikalahasti"],
        "Guntur": ["Tenali", "Narasaraopet", "Bapatla", "Mangalagiri", "Sattenapalle", "Ponnoor"],
        "Krishna": ["Gudivada", "Nuzvid", "Jaggaiahpeta", "Machilipatnam", "Vuyyuru", "Kanchikacherla"],
        "Kurnool": ["Nandyal", "Adoni", "Yemmiganur", "Dhone", "Allagadda", "Nandikotkur", "Atmakur"],
    },
    "Gujarat": {
        "Anand": ["Petlad", "Borsad", "Umreth", "Khambhat", "Tarapur", "Sojitra", "Anklav"],
        "Junagadh": ["Keshod", "Visavadar", "Manavadar", "Malia", "Mendarda", "Vanthali", "Bhesan"],
        "Kutch": ["Bhuj", "Anjar", "Gandhidham", "Mandvi", "Nakhatrana", "Mundra", "Rapar", "Bhachau"],
        "Vadodara": ["Dabhoi", "Karjan", "Padra", "Savli", "Waghodia", "Sinor", "Desar"],
    },
    "Kerala": {
        "Idukki": ["Munnar", "Devikulam", "Udumbanchola", "Thodupuzha", "Peermade"],
        "Wayanad": ["Kalpetta", "Mananthavady", "Sulthan Bathery", "Vythiri", "Ambalavayal"],
        "Kottayam": ["Changanassery", "Kanjirappally", "Pala", "Vaikom", "Ettumanoor"],
        "Palakkad": ["Ottapalam", "Mannarkkad", "Chittur", "Alathur", "Pattambi"],
    },
    "Punjab": {
        "Ludhiana": ["Jagraon", "Khanna", "Samrala", "Payal", "Raikot"],
        "Jalandhar": ["Phillaur", "Nakodar", "Shahkot", "Adampur"],
        "Amritsar": ["Ajnala", "Baba Bakala", "Majitha", "Attari"],
        "Patiala": ["Nabha", "Rajpura", "Samana", "Patran"],
    },
    "Madhya Pradesh": {
        "Indore": ["Depalpur", "Sanwer", "Mhow", "Hatod"],
        "Ujjain": ["Nagda", "Khachrod", "Mahidpur", "Tarana", "Barnagar"],
        "Chhindwara": ["Pandhurna", "Sausar", "Parasia", "Amarwara", "Chourai"],
        "Hoshangabad": ["Itarsi", "Pipariya", "Seoni Malwa", "Babai"],
    },
    "Himachal Pradesh": {
        "Shimla": ["Theog", "Kotkhai", "Jubbal", "Rohru", "Rampur", "Sunni"],
        "Kullu": ["Manali", "Banjar", "Anni", "Nirmand"],
        "Kinnore": ["Kalpa", "Sangla", "Nichar", "Pooh"],
    },
    "Jammu & Kashmir": {
        "Baramulla": ["Sopore", "Pattan", "Tangmarg", "Uri", "Rafiabad"],
        "Shopian": ["Zainapora", "Keller", "Hermain"],
        "Srinagar": ["Shalteng", "Chanapora", "Khanyar", "Eidgah"],
    }
}


def get_all_districts(state: str = None) -> list:
    """Return sorted list of districts, optionally filtered by state."""
    if state and state in LOCATION_DATA:
        return sorted(list(LOCATION_DATA[state].keys()))
    
    # Return all unique districts across states
    districts = set()
    for s_dict in LOCATION_DATA.values():
        districts.update(s_dict.keys())
    return sorted(list(districts))


def get_villages_for_district(district: str, state: str = None) -> list:
    """Return sorted list of villages for a given district."""
    if state and state in LOCATION_DATA:
        if district in LOCATION_DATA[state]:
            return sorted(LOCATION_DATA[state][district])
    
    # Search across states for the matching district
    for s, s_dict in LOCATION_DATA.items():
        if district in s_dict:
            return sorted(s_dict[district])
            
    return []
