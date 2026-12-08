"""Complete curated 105-template wedding catalog covering Section 7 & Section 8 collections."""

from typing import Any

# Category definitions grouped under Section 7 (A, B, C, D)
TEMPLATE_CATEGORY_SEEDS: list[dict[str, Any]] = [
    # A. Indian Traditional
    {"slug": "traditional-indian", "name": "Traditional Indian", "group_type": "indian_traditional", "display_order": 1},
    {"slug": "south-indian", "name": "South Indian", "group_type": "indian_traditional", "display_order": 2},
    {"slug": "north-indian", "name": "North Indian", "group_type": "indian_traditional", "display_order": 3},
    {"slug": "kerala-traditional", "name": "Kerala Traditional", "group_type": "indian_traditional", "display_order": 4},
    {"slug": "tamil-traditional", "name": "Tamil Traditional", "group_type": "indian_traditional", "display_order": 5},
    {"slug": "telugu-traditional", "name": "Telugu Traditional", "group_type": "indian_traditional", "display_order": 6},
    {"slug": "kannada-traditional", "name": "Kannada Traditional", "group_type": "indian_traditional", "display_order": 7},
    {"slug": "bengali-traditional", "name": "Bengali Traditional", "group_type": "indian_traditional", "display_order": 8},
    {"slug": "marathi-traditional", "name": "Marathi Traditional", "group_type": "indian_traditional", "display_order": 9},
    {"slug": "punjabi-traditional", "name": "Punjabi Traditional", "group_type": "indian_traditional", "display_order": 10},
    {"slug": "gujarati-traditional", "name": "Gujarati Traditional", "group_type": "indian_traditional", "display_order": 11},
    {"slug": "rajasthani-traditional", "name": "Rajasthani Traditional", "group_type": "indian_traditional", "display_order": 12},
    {"slug": "kashmiri-traditional", "name": "Kashmiri Traditional", "group_type": "indian_traditional", "display_order": 13},
    {"slug": "assamese-traditional", "name": "Assamese Traditional", "group_type": "indian_traditional", "display_order": 14},
    {"slug": "odia-traditional", "name": "Odia Traditional", "group_type": "indian_traditional", "display_order": 15},
    # B. Religious
    {"slug": "hindu", "name": "Hindu", "group_type": "religious", "display_order": 16},
    {"slug": "muslim", "name": "Muslim", "group_type": "religious", "display_order": 17},
    {"slug": "christian", "name": "Christian", "group_type": "religious", "display_order": 18},
    {"slug": "sikh", "name": "Sikh", "group_type": "religious", "display_order": 19},
    {"slug": "buddhist", "name": "Buddhist", "group_type": "religious", "display_order": 20},
    {"slug": "jain", "name": "Jain", "group_type": "religious", "display_order": 21},
    {"slug": "interfaith", "name": "Interfaith", "group_type": "religious", "display_order": 22},
    {"slug": "secular", "name": "Secular", "group_type": "religious", "display_order": 23},
    # C. Western
    {"slug": "european-classic", "name": "European Classic", "group_type": "western", "display_order": 24},
    {"slug": "english-garden", "name": "English Garden", "group_type": "western", "display_order": 25},
    {"slug": "french-romance", "name": "French Romance", "group_type": "western", "display_order": 26},
    {"slug": "italian-luxury", "name": "Italian Luxury", "group_type": "western", "display_order": 27},
    {"slug": "american-modern", "name": "American Modern", "group_type": "western", "display_order": 28},
    {"slug": "rustic-western", "name": "Rustic Western", "group_type": "western", "display_order": 29},
    {"slug": "bohemian", "name": "Bohemian", "group_type": "western", "display_order": 30},
    {"slug": "beach-wedding", "name": "Beach Wedding", "group_type": "western", "display_order": 31},
    {"slug": "destination-wedding", "name": "Destination Wedding", "group_type": "western", "display_order": 32},
    {"slug": "minimalist-contemporary", "name": "Minimalist Contemporary", "group_type": "western", "display_order": 33},
    # D. Design Styles
    {"slug": "luxury", "name": "Luxury", "group_type": "design_style", "display_order": 34},
    {"slug": "royal", "name": "Royal", "group_type": "design_style", "display_order": 35},
    {"slug": "minimal", "name": "Minimal", "group_type": "design_style", "display_order": 36},
    {"slug": "floral", "name": "Floral", "group_type": "design_style", "display_order": 37},
    {"slug": "watercolour", "name": "Watercolour", "group_type": "design_style", "display_order": 38},
    {"slug": "botanical", "name": "Botanical", "group_type": "design_style", "display_order": 39},
    {"slug": "vintage", "name": "Vintage", "group_type": "design_style", "display_order": 40},
    {"slug": "art-deco", "name": "Art Deco", "group_type": "design_style", "display_order": 41},
    {"slug": "pastel", "name": "Pastel", "group_type": "design_style", "display_order": 42},
    {"slug": "gold-foil", "name": "Gold Foil", "group_type": "design_style", "display_order": 43},
    {"slug": "marble", "name": "Marble", "group_type": "design_style", "display_order": 44},
    {"slug": "illustration", "name": "Illustration", "group_type": "design_style", "display_order": 45},
    {"slug": "handcrafted", "name": "Handcrafted", "group_type": "design_style", "display_order": 46},
    {"slug": "contemporary", "name": "Contemporary", "group_type": "design_style", "display_order": 47},
    {"slug": "elegant-typography", "name": "Elegant Typography", "group_type": "design_style", "display_order": 48},
]

DEFAULT_SECTIONS = [
    "hero", "couple", "family", "countdown", "story", "events", "gallery", "maps", "rsvp", "wishes", "gift", "music"
]

# Helper to construct clean distinct template records
def _tpl(
    code: str,
    name: str,
    cat_slug: str,
    *,
    country: str = "India",
    state: str | None = None,
    region: str | None = None,
    religion: str = "Hindu",
    community: str = "Indian",
    style: str = "Luxury",
    color: str = "Ivory & Gold",
    wedding_type: str = "Full Wedding",
    tradition_type: str = "traditional",
    luxury_tier: str = "luxury",
    orientation: str = "portrait",
    is_premium: bool = True,
    is_featured: bool = False,
    popularity: int = 80,
    price_minor: int = 149900,
    default_lang: str = "en",
    motif: str = "botanical_wreath",
    border_style: str = "double_royal",
    heading_font: str = "Cormorant Garamond, Georgia, serif",
    body_font: str = "Plus Jakarta Sans, sans-serif",
    primary: str = "#173F35",
    secondary: str = "#F8F5EF",
    accent: str = "#C6A66B",
    bg: str = "#FCF9F4",
    text: str = "#292B29",
    sample_couple: str = "Ananya & Karthik",
    desc: str | None = None,
) -> dict[str, Any]:
    slug = (
        name.lower()
        .replace("&", "and")
        .replace("'", "")
        .replace(" ", "-")
    )
    return {
        "code": code,
        "slug": slug,
        "name": name,
        "category_slug": cat_slug,
        "subcategory": style,
        "description": desc
        or f"{name} — crafted for {religion} and {state or region or country} celebrations with bespoke {color} artistry, responsive mobile flow, multi-event schedule, maps, and RSVP.",
        "country": country,
        "state": state,
        "region": region,
        "religion": religion,
        "community": community,
        "style": style,
        "color": color,
        "wedding_type": wedding_type,
        "tradition_type": tradition_type,
        "luxury_tier": luxury_tier,
        "orientation": orientation,
        "is_premium": is_premium,
        "is_featured": is_featured,
        "popularity_score": popularity,
        "default_language": default_lang,
        "supported_sections": DEFAULT_SECTIONS if country == "India" else [s for s in DEFAULT_SECTIONS if s != "gift"] + ["gift"],
        "price_minor": 0 if not is_premium else price_minor,
        "palette": {
            "name": color,
            "primary_hex": primary,
            "secondary_hex": secondary,
            "accent_hex": accent,
            "background_hex": bg,
            "text_hex": text,
        },
        "design_config": {
            "motif": motif,
            "border_style": border_style,
            "heading_font": heading_font,
            "body_font": body_font,
            "animation_preset": "royal_reveal" if luxury_tier in ("luxury", "royal") else "subtle",
            "gallery_layout": "masonry",
        },
        "sample_couple": sample_couple,
    }


def build_105_templates() -> list[dict[str, Any]]:
    """Return 105 distinct templates: the 50 named Section 8 designs + 55 curated baseline/regional designs."""
    items: list[dict[str, Any]] = [
        # --- 1-5: KERALA COLLECTION (Section 8) ---
        _tpl("KRL-001", "Kerala Kasavu Elegance", "kerala-traditional", state="Kerala", region="South India", community="Malayali", style="Handcrafted", color="Ivory & Forest Gold", is_featured=True, popularity=99, default_lang="ml", motif="kasavu_gold", border_style="kasavu_stripe", primary="#173F35", secondary="#FAF6ED", accent="#C6A66B", bg="#FCF9F2", sample_couple="Meera & Arjun"),
        _tpl("KRL-002", "Mural Heritage", "kerala-traditional", state="Kerala", region="South India", community="Malayali", style="Illustration", color="Antique Red & Gold", is_featured=True, popularity=95, default_lang="ml", motif="kerala_mural", border_style="scallop_arch", primary="#7E2A22", secondary="#F6EFE2", accent="#C49A45", bg="#FAF3E6", sample_couple="Devika & Siddharth"),
        _tpl("KRL-003", "Temple Grandeur", "kerala-traditional", state="Kerala", region="South India", community="Malayali", style="Royal", color="Teak & Temple Gold", popularity=93, luxury_tier="royal", default_lang="ml", motif="temple_arch", border_style="kasavu_stripe", primary="#432818", secondary="#F9F4E8", accent="#C6A66B", bg="#FCF7EB", sample_couple="Lakshmi & Pranav"),
        _tpl("KRL-004", "Backwater Romance", "kerala-traditional", state="Kerala", region="South India", community="Malayali", style="Watercolour", color="Lagoon Teal & Sunset", popularity=91, tradition_type="fusion", default_lang="ml", motif="backwater_palms", border_style="minimal_hairline", primary="#1B5E54", secondary="#F7F1E5", accent="#D48C6A", bg="#FBF7EE", sample_couple="Nandini & Vivek"),
        _tpl("KRL-005", "Onam Floral Wedding", "kerala-traditional", state="Kerala", region="South India", community="Malayali", style="Floral", color="Marigold & Ivory", popularity=92, default_lang="ml", motif="pookalam_ring", border_style="kasavu_stripe", primary="#1F4D3A", secondary="#FFF9EB", accent="#D89228", bg="#FFFDF6", sample_couple="Revathi & Gokul"),

        # --- 6-10: TAMIL NADU COLLECTION (Section 8) ---
        _tpl("TML-006", "Chettinad Royal", "tamil-traditional", state="Tamil Nadu", region="South India", community="Tamil", style="Royal", color="Burgundy & Heritage Gold", is_featured=True, popularity=94, luxury_tier="royal", default_lang="ta", motif="palace_arch", border_style="scallop_arch", primary="#6A1B29", secondary="#F8F2E7", accent="#C9A24D", bg="#FCF8F0", sample_couple="Kavya & Arvind"),
        _tpl("TML-007", "Kanchipuram Gold", "tamil-traditional", state="Tamil Nadu", region="South India", community="Tamil", style="Gold Foil", color="Crimson Silk & Zari", popularity=92, default_lang="ta", motif="kasavu_gold", border_style="kasavu_stripe", primary="#7B1E26", secondary="#FBF5EA", accent="#D4AF37", bg="#FDF9F0", sample_couple="Janani & Karthikeyan"),
        _tpl("TML-008", "Meenakshi Heritage", "tamil-traditional", state="Tamil Nadu", region="South India", community="Tamil", style="Traditional", color="Peacock Emerald & Gold", popularity=90, default_lang="ta", motif="gopuram", border_style="scallop_arch", primary="#0F4C45", secondary="#F7F3EA", accent="#C99E46", bg="#FAF7EF", sample_couple="Shruti & Vignesh"),
        _tpl("TML-009", "Temple Gopuram Elegance", "tamil-traditional", state="Tamil Nadu", region="South India", community="Tamil", style="Royal", color="Sandstone & Bronze", popularity=89, default_lang="ta", motif="temple_arch", border_style="double_royal", primary="#5A3921", secondary="#F7F1E7", accent="#B98E48", bg="#FBF7EF", sample_couple="Aishwarya & Harish"),
        _tpl("TML-010", "Tamil Classic Maroon", "tamil-traditional", state="Tamil Nadu", region="South India", community="Tamil", style="Luxury", color="Deep Maroon & Ivory", popularity=88, default_lang="ta", motif="hindu_mandala", border_style="kasavu_stripe", primary="#5C131E", secondary="#FAF6EE", accent="#C6A66B", bg="#FCF9F3", sample_couple="Priya & Madhavan"),

        # --- 11-15: ANDHRA & TELANGANA COLLECTION (Section 8) ---
        _tpl("TEL-011", "Telugu Pelli", "telugu-traditional", state="Andhra Pradesh", region="South India", community="Telugu", style="Traditional", color="Saffron & Emerald", is_featured=True, popularity=91, default_lang="te", motif="ganesh_kalash", border_style="kasavu_stripe", primary="#174738", secondary="#FFF8EC", accent="#D9822B", bg="#FFFDF7", sample_couple="Spandana & Rohith"),
        _tpl("TEL-012", "Charminar Heritage", "telugu-traditional", state="Telangana", region="South India", community="Hyderabadi", style="Royal", color="Royal Blue & Gold", religion="Muslim", popularity=89, luxury_tier="royal", default_lang="te", motif="mughal_arch", border_style="scallop_arch", primary="#1A355B", secondary="#F7F4EC", accent="#C8A252", bg="#FAF8F2", sample_couple="Zoya & Farhan"),
        _tpl("TEL-013", "Kalamkari Romance", "telugu-traditional", state="Andhra Pradesh", region="South India", community="Telugu", style="Handcrafted", color="Indigo & Earth", popularity=87, default_lang="te", motif="kerala_mural", border_style="double_royal", primary="#253E52", secondary="#F6EFE2", accent="#B5653B", bg="#FAF4EA", sample_couple="Harika & Teja"),
        _tpl("TEL-014", "Nizam Royal Wedding", "telugu-traditional", state="Telangana", region="South India", community="Deccani", style="Luxury", color="Obsidian Emerald & Pearl", popularity=90, luxury_tier="royal", default_lang="te", motif="palace_arch", border_style="double_royal", primary="#163930", secondary="#F6F2E9", accent="#C6A66B", bg="#FBF8F1", sample_couple="Sana & Aamir"),
        _tpl("TEL-015", "Deccan Gold", "telugu-traditional", state="Telangana", region="South India", community="Telugu", style="Gold Foil", color="Champagne & Charcoal", popularity=86, default_lang="te", motif="art_deco_geo", border_style="double_royal", primary="#382F29", secondary="#F9F5EB", accent="#C8A458", bg="#FCF9F2", sample_couple="Keerthi & Vamshi"),

        # --- 16-20: KARNATAKA COLLECTION (Section 8) ---
        _tpl("KAR-016", "Mysore Palace Royal", "kannada-traditional", state="Karnataka", region="South India", community="Kannadiga", style="Royal", color="Mysore Silk Gold & Crimson", is_featured=True, popularity=93, luxury_tier="royal", default_lang="kn", motif="palace_arch", border_style="scallop_arch", primary="#6E1E2B", secondary="#FAF4E6", accent="#D2A647", bg="#FDF9F0", sample_couple="Sahana & Rakshit"),
        _tpl("KAR-017", "Sandalwood Elegance", "kannada-traditional", state="Karnataka", region="South India", community="Kannadiga", style="Minimal", color="Sandalwood & Sage", popularity=88, default_lang="kn", motif="kasavu_gold", border_style="minimal_hairline", primary="#4B382A", secondary="#F6F1E6", accent="#A8B5A0", bg="#FAF7F0", sample_couple="Anusha & Nikhil"),
        _tpl("KAR-018", "Hampi Heritage", "kannada-traditional", state="Karnataka", region="South India", community="Kannadiga", style="Vintage", color="Terracotta Stone & Ochre", popularity=85, default_lang="kn", motif="temple_arch", border_style="double_royal", primary="#6A3C26", secondary="#F7EFE2", accent="#C79144", bg="#FBF5EA", sample_couple="Apeksha & Darshan"),
        _tpl("KAR-019", "Coorg Garden Wedding", "kannada-traditional", state="Karnataka", region="South India", community="Kodava", style="Botanical", color="Coffee Leaf & Ivory", popularity=90, tradition_type="fusion", default_lang="kn", motif="botanical_wreath", border_style="minimal_hairline", primary="#1F4437", secondary="#F4F6F0", accent="#B5935A", bg="#FBFBF7", sample_couple="Belliappa & Rashmi"),
        _tpl("KAR-020", "Karnataka Silk Heritage", "kannada-traditional", state="Karnataka", region="South India", community="Kannadiga", style="Handcrafted", color="Royal Plum & Gold", popularity=87, default_lang="kn", motif="hindu_mandala", border_style="kasavu_stripe", primary="#4F2142", secondary="#F9F4EA", accent="#C9A24B", bg="#FCF8F0", sample_couple="Nethra & Yashas"),

        # --- 21-30: NORTH INDIAN COLLECTION (Section 8) ---
        _tpl("NRT-021", "Rajasthani Rajwada", "rajasthani-traditional", state="Rajasthan", region="North India", community="Marwari", style="Royal", color="Royal Vermilion & Gold", is_featured=True, popularity=96, luxury_tier="royal", default_lang="hi", motif="palace_arch", border_style="scallop_arch", primary="#8A1C24", secondary="#FAF1E1", accent="#D2A241", bg="#FDF7EB", sample_couple="Rhea & Vikramaditya"),
        _tpl("NRT-022", "Punjabi Phulkari", "punjabi-traditional", state="Punjab", region="North India", community="Punjabi", style="Illustration", color="Fuchsia, Marigold & Emerald", popularity=92, default_lang="hi", motif="phulkari_diamond", border_style="kasavu_stripe", primary="#8F1D51", secondary="#FFF7EA", accent="#E09426", bg="#FFFBF3", sample_couple="Simran & Kabir"),
        _tpl("NRT-023", "Mughal Garden", "north-indian", state="Delhi", region="North India", community="North Indian", style="Floral", color="Emerald & Dusty Rose", popularity=91, religion="Muslim", default_lang="hi", motif="mughal_arch", border_style="scallop_arch", primary="#173F35", secondary="#F8EFEA", accent="#C6A66B", bg="#FCF8F3", sample_couple="Aisha & Zain"),
        _tpl("NRT-024", "Banarasi Royal", "north-indian", state="Uttar Pradesh", region="North India", community="North Indian", style="Gold Foil", color="Sindoor Red & Zari", popularity=90, luxury_tier="royal", default_lang="hi", motif="hindu_mandala", border_style="kasavu_stripe", primary="#7E161E", secondary="#FBF4E7", accent="#D4AC45", bg="#FDF9EF", sample_couple="Niharika & Aditya"),
        _tpl("NRT-025", "Kashmiri Chinar", "kashmiri-traditional", state="Jammu & Kashmir", region="North India", community="Kashmiri", style="Botanical", color="Chinar Autumn & Cream", popularity=88, default_lang="hi", motif="botanical_wreath", border_style="double_royal", primary="#6E2E1E", secondary="#F8F2E8", accent="#B88746", bg="#FCF7EE", sample_couple="Meher & Ayan"),
        _tpl("NRT-026", "Gujarati Bandhani", "gujarati-traditional", state="Gujarat", region="West India", community="Gujarati", style="Handcrafted", color="Bandhani Red & Mustard", popularity=89, default_lang="hi", motif="bandhani_dots", border_style="kasavu_stripe", primary="#8B1E24", secondary="#FFF6E8", accent="#D69228", bg="#FFFBF2", sample_couple="Dhwani & Parth"),
        _tpl("NRT-027", "Bengali Shubho Bibaho", "bengali-traditional", state="West Bengal", region="East India", community="Bengali", style="Traditional", color="Alpona White & Crimson", popularity=91, default_lang="en", motif="pookalam_ring", border_style="scallop_arch", primary="#8C1D24", secondary="#FCF7F2", accent="#C59845", bg="#FFFDF9", sample_couple="Roshni & Sourav"),
        _tpl("NRT-028", "Assamese Jaapi", "assamese-traditional", state="Assam", region="Northeast India", community="Assamese", style="Handcrafted", color="Muga Silk & Gamusa Red", popularity=84, default_lang="en", motif="pookalam_ring", border_style="kasavu_stripe", primary="#7C1D21", secondary="#FAF3E2", accent="#C69C48", bg="#FDF8EC", sample_couple="Prerona & Ankur"),
        _tpl("NRT-029", "Marathi Peshwai", "marathi-traditional", state="Maharashtra", region="West India", community="Marathi", style="Royal", color="Paithani Plum & Gold", popularity=89, default_lang="hi", motif="maratha_arch", border_style="scallop_arch", primary="#5A1C46", secondary="#FAF4E8", accent="#CFA244", bg="#FCF8EE", sample_couple="Sayali & Omkar"),
        _tpl("NRT-030", "Himalayan Wedding", "north-indian", state="Uttarakhand", region="North India", community="Pahadi", style="Watercolour", color="Pine Green & Mist Ivory", popularity=86, tradition_type="fusion", default_lang="hi", motif="botanical_wreath", border_style="minimal_hairline", primary="#1D443B", secondary="#F2F6F3", accent="#B69962", bg="#F9FBF9", sample_couple="Ishita & Raghav"),

        # --- 31-40: RELIGIOUS COLLECTION (Section 8 — culturally faithful) ---
        _tpl("REL-031", "Hindu Sacred Mandala", "hindu", region="Pan-India", religion="Hindu", community="Hindu", style="Traditional", color="Saffron Gold & Forest", popularity=94, default_lang="hi", motif="hindu_mandala", border_style="double_royal", primary="#173F35", secondary="#FAF5EA", accent="#C89B3C", bg="#FDF9F1", sample_couple="Gayatri & Karthik"),
        _tpl("REL-032", "Ganesh Blessings", "hindu", region="Pan-India", religion="Hindu", community="Hindu", style="Traditional", color="Kumkum Red & Gold", popularity=93, default_lang="hi", motif="ganesh_kalash", border_style="kasavu_stripe", primary="#7E1E1E", secondary="#FAF4E9", accent="#D2A443", bg="#FCF8EF", sample_couple="Shreya & Rohan"),
        _tpl("REL-033", "Radha Krishna Romance", "hindu", region="Pan-India", religion="Hindu", community="Hindu", style="Illustration", color="Peacock Teal & Gold", popularity=91, default_lang="hi", motif="radha_krishna_flute", border_style="scallop_arch", primary="#124E5B", secondary="#F6F3EA", accent="#C9A24D", bg="#FAF8F1", sample_couple="Vrinda & Madhukar"),
        _tpl("REL-034", "Muslim Nikah Gold", "muslim", region="Pan-India", religion="Muslim", community="Muslim", style="Gold Foil", color="Emerald & Champagne Gold", is_featured=True, popularity=95, default_lang="en", motif="islamic_arabesque", border_style="scallop_arch", primary="#123D32", secondary="#F7F3EA", accent="#C9A555", bg="#FBF8F0", sample_couple="Zara & Imran"),
        _tpl("REL-035", "Islamic Geometric Elegance", "muslim", region="International", religion="Muslim", community="Muslim", style="Luxury", color="Midnight Navy & Gold", popularity=92, default_lang="en", motif="islamic_arabesque", border_style="double_royal", primary="#162944", secondary="#F5F3EE", accent="#C7A353", bg="#FAF8F3", sample_couple="Hana & Tariq"),
        _tpl("REL-036", "Christian White Chapel", "christian", state="Kerala", region="South India", religion="Christian", community="Christian", style="Minimal", color="Ivory, Sage & Pearl", is_featured=True, popularity=94, default_lang="en", motif="chapel_arch", border_style="minimal_hairline", primary="#173F35", secondary="#F8F5EF", accent="#A8B5A0", bg="#FDFCF8", sample_couple="Rachel & Thomas"),
        _tpl("REL-037", "Christian Floral Cross", "christian", state="Goa", region="West India", religion="Christian", community="Christian", style="Floral", color="Dusty Rose & Ivory", popularity=90, default_lang="en", motif="christian_cross", border_style="double_royal", primary="#2A443C", secondary="#F8F2F0", accent="#C6958D", bg="#FCF9F7", sample_couple="Hannah & Daniel"),
        _tpl("REL-038", "Sikh Anand Karaj", "sikh", state="Punjab", region="North India", religion="Sikh", community="Sikh", style="Royal", color="Royal Saffron & Navy", popularity=91, luxury_tier="royal", default_lang="en", motif="sikh_anand", border_style="scallop_arch", primary="#1B3258", secondary="#FAF5E9", accent="#D69F37", bg="#FDF9F0", sample_couple="Harpreet & Gurpreet"),
        _tpl("REL-039", "Buddhist Lotus", "buddhist", region="Pan-India", religion="Buddhist", community="Buddhist", style="Minimal", color="Lotus Blush & Gold", popularity=86, default_lang="en", motif="buddhist_lotus", border_style="minimal_hairline", primary="#4F3B36", secondary="#F9F2EE", accent="#C9A25B", bg="#FCF8F5", sample_couple="Tenzin & Maya"),
        _tpl("REL-040", "Jain Heritage", "jain", state="Gujarat", region="West India", religion="Jain", community="Jain", style="Traditional", color="Ahimsa White & Amber Gold", popularity=87, default_lang="hi", motif="jain_ahimsa_lotus", border_style="double_royal", primary="#5B3D1E", secondary="#FAF6EE", accent="#C9A043", bg="#FCF9F2", sample_couple="Palak & Siddharth"),

        # --- 41-50: WESTERN COLLECTION (Section 8) ---
        _tpl("WST-041", "French Chateau", "french-romance", country="France", region="Europe", religion="Secular", community="European", style="Luxury", color="Champagne & Slate", is_featured=True, popularity=93, tradition_type="modern", price_minor=199900, motif="botanical_wreath", border_style="double_royal", primary="#2F3B36", secondary="#F7F4EE", accent="#C6A66B", bg="#FBF9F4", sample_couple="Camille & Julien"),
        _tpl("WST-042", "English Rose Garden", "english-garden", country="United Kingdom", region="Europe", religion="Christian", community="British", style="Floral", color="English Rose & Sage", popularity=90, tradition_type="traditional", price_minor=179900, motif="botanical_wreath", border_style="minimal_hairline", primary="#354A3E", secondary="#F8F3F1", accent="#D8B9B4", bg="#FCF9F7", sample_couple="Charlotte & Oliver"),
        _tpl("WST-043", "Italian Amalfi", "italian-luxury", country="Italy", region="Europe", religion="Secular", community="Italian", style="Illustration", color="Amalfi Lemon & Cobalt", popularity=92, tradition_type="fusion", price_minor=199900, motif="botanical_wreath", border_style="scallop_arch", primary="#1A4472", secondary="#FAF6E8", accent="#D6B047", bg="#FDFBF3", sample_couple="Sofia & Matteo"),
        _tpl("WST-044", "Mediterranean Blue", "european-classic", country="Greece", region="Europe", religion="Secular", community="Mediterranean", style="Minimal", color="Santorini Blue & Crisp Ivory", popularity=89, tradition_type="modern", motif="art_deco_geo", border_style="minimal_hairline", primary="#1E4A6F", secondary="#F4F7FA", accent="#A8C0D6", bg="#FAFBFD", sample_couple="Elena & Lucas"),
        _tpl("WST-045", "American Rustic Barn", "rustic-western", country="United States", region="North America", religion="Secular", community="Western", style="Vintage", color="Cedar Bark & Olive", popularity=85, tradition_type="traditional", motif="botanical_wreath", border_style="double_royal", primary="#4B372B", secondary="#F5EFE6", accent="#8C9A7F", bg="#FAF6EF", sample_couple="Savannah & Liam"),
        _tpl("WST-046", "New York Modern Luxury", "american-modern", country="United States", region="North America", religion="Secular", community="Modern", style="Art Deco", color="Black Tie Charcoal & Gold", is_featured=True, popularity=94, tradition_type="modern", luxury_tier="royal", price_minor=229900, motif="art_deco_geo", border_style="minimal_hairline", primary="#222422", secondary="#F6F3EC", accent="#C6A66B", bg="#FCFBF8", sample_couple="Claire & Ethan"),
        _tpl("WST-047", "Scandinavian Minimal", "minimalist-contemporary", country="Sweden", region="Europe", religion="Secular", community="Nordic", style="Minimal", color="Nordic Linen & Stone", popularity=88, tradition_type="modern", is_premium=False, price_minor=0, motif="scandi_minimal", border_style="minimal_hairline", primary="#2D3330", secondary="#F4F3EF", accent="#A8B5A0", bg="#FAF9F6", sample_couple="Freja & Noah"),
        _tpl("WST-048", "Bohemian Desert", "bohemian", country="United States", region="North America", religion="Secular", community="Boho", style="Handcrafted", color="Terracotta & Sand", popularity=87, tradition_type="fusion", motif="botanical_wreath", border_style="minimal_hairline", primary="#7C4432", secondary="#F6EFE6", accent="#C99778", bg="#FBF6F0", sample_couple="Maya & Leo"),
        _tpl("WST-049", "Hawaiian Beach Romance", "beach-wedding", country="United States", region="Pacific", religion="Secular", community="Destination", style="Watercolour", color="Seafoam & Coral", popularity=86, tradition_type="fusion", motif="backwater_palms", border_style="minimal_hairline", primary="#1A5C5C", secondary="#F4F9F7", accent="#D89B8B", bg="#FAFCFB", sample_couple="Leilani & Kai"),
        _tpl("WST-050", "Royal European Baroque", "european-classic", country="Austria", region="Europe", religion="Christian", community="European", style="Royal", color="Imperial Forest & Gilt", popularity=91, luxury_tier="royal", price_minor=249900, motif="palace_arch", border_style="double_royal", primary="#173F35", secondary="#F8F4EA", accent="#C6A66B", bg="#FCF9F0", sample_couple="Victoria & Alexander"),
    ]

    # --- 51-105: 55 ADDITIONAL DISTINCT TEMPLATES ACROSS BASELINE STYLES, REGIONS & PALETTES ---
    extra_specs = [
        ("BSL-051", "Malabar Syrian Christian Gold", "kerala-traditional", "India", "Kerala", "South India", "Christian", "Luxury", "Antique Gold & Ivory", False, "chapel_arch", "#173F35", "#C6A66B"),
        ("BSL-052", "Travancore Royal Palm", "kerala-traditional", "India", "Kerala", "South India", "Hindu", "Royal", "Emerald & Brass", True, "kasavu_gold", "#154033", "#D0A650"),
        ("BSL-053", "Kochi Coastal Minimal", "kerala-traditional", "India", "Kerala", "South India", "Interfaith", "Minimal", "Ivory & Sea Sage", False, "backwater_palms", "#234F47", "#A8B5A0"),
        ("BSL-054", "Thrissur Pooram Festive", "kerala-traditional", "India", "Kerala", "South India", "Hindu", "Illustration", "Crimson & Brass Gold", True, "pookalam_ring", "#7A1F24", "#D89A32"),
        ("BSL-055", "Malabar Nikah Silk", "kerala-traditional", "India", "Kerala", "South India", "Muslim", "Luxury", "Jade & Pearl Gold", True, "islamic_arabesque", "#13473C", "#C9A55A"),
        ("BSL-056", "Pondicherry French Villa", "tamil-traditional", "India", "Tamil Nadu", "South India", "Interfaith", "Watercolour", "Bougainvillea & Mustard", True, "botanical_wreath", "#7B2D48", "#D6A13C"),
        ("BSL-057", "Coimbatore Silk Loom", "tamil-traditional", "India", "Tamil Nadu", "South India", "Hindu", "Handcrafted", "Plum & Zari Gold", True, "kasavu_gold", "#521E43", "#CCA244"),
        ("BSL-058", "Madurai Jasmine Wreath", "tamil-traditional", "India", "Tamil Nadu", "South India", "Hindu", "Floral", "Jasmine Cream & Forest", False, "pookalam_ring", "#173F35", "#D2B271"),
        ("BSL-059", "Goan Sunset Arch", "beach-wedding", "India", "Goa", "West India", "Interfaith", "Destination", "Coral Blush & Palm", True, "backwater_palms", "#224E4A", "#D89A8A"),
        ("BSL-060", "Goan Heritage Azulejo", "christian", "India", "Goa", "West India", "Christian", "Illustration", "Portuguese Blue & White", True, "christian_cross", "#1C4670", "#C6A66B"),
        ("BSL-061", "Udaipur Lake Palace", "rajasthani-traditional", "India", "Rajasthan", "North India", "Hindu", "Royal", "Sandstone & Peacock", True, "palace_arch", "#1D4958", "#CFA24B"),
        ("BSL-062", "Jaipur Pink City Arch", "rajasthani-traditional", "India", "Rajasthan", "North India", "Hindu", "Floral", "Terracotta Pink & Gold", True, "palace_arch", "#8D3E48", "#C89D4C"),
        ("BSL-063", "Jodhpur Blue Haveli", "rajasthani-traditional", "India", "Rajasthan", "North India", "Hindu", "Vintage", "Indigo & Sandstone", True, "temple_arch", "#223D66", "#C8A054"),
        ("BSL-064", "Odia Konark Wheel", "odia-traditional", "India", "Odisha", "East India", "Hindu", "Handcrafted", "Tussar Silk & Crimson", True, "hindu_mandala", "#70241F", "#C79642"),
        ("BSL-065", "Sambalpuri Ikats", "odia-traditional", "India", "Odisha", "East India", "Hindu", "Traditional", "Ikat Maroon & Ochre", True, "kasavu_gold", "#612029", "#C59746"),
        ("BSL-066", "Lucknow Chikankari Ivory", "muslim", "India", "Uttar Pradesh", "North India", "Muslim", "Minimal", "Chikan White & Silver", True, "islamic_arabesque", "#2B3C3A", "#B5B2A8"),
        ("BSL-067", "Amritsar Golden Heritage", "sikh", "India", "Punjab", "North India", "Sikh", "Gold Foil", "Golden Amber & Ivory", True, "sikh_anand", "#5A3D16", "#D4A843"),
        ("BSL-068", "Mumbai Art Deco Gala", "art-deco", "India", "Maharashtra", "West India", "Secular", "Art Deco", "Marine Green & Brass", True, "art_deco_geo", "#173F35", "#C6A66B"),
        ("BSL-069", "Pune Minimalist Script", "marathi-traditional", "India", "Maharashtra", "West India", "Hindu", "Elegant Typography", "Slate & Antique Gold", False, "minimal_hairline", "#292B29", "#C6A66B"),
        ("BSL-070", "Bengaluru Botanical Glasshouse", "luxury", "India", "Karnataka", "South India", "Interfaith", "Botanical", "Forest Green & Blush", True, "botanical_wreath", "#173F35", "#D8B9B4"),
        ("BSL-071", "Hyderabad Pearl Velvet", "telugu-traditional", "India", "Telangana", "South India", "Hindu", "Royal", "Velvet Plum & Pearl", True, "palace_arch", "#4D1D3D", "#D5B57B"),
        ("BSL-072", "Kolkata Terracotta Alpona", "bengali-traditional", "India", "West Bengal", "East India", "Hindu", "Handcrafted", "Sindoor & Ivory", True, "pookalam_ring", "#852222", "#C79B46"),
        ("BSL-073", "Surat Diamond Foil", "gujarati-traditional", "India", "Gujarat", "West India", "Jain", "Gold Foil", "Champagne & Charcoal", True, "jain_ahimsa_lotus", "#2F2B28", "#C8A763"),
        ("BSL-074", "Shimla Cedar Manor", "vintage", "India", "Himachal Pradesh", "North India", "Secular", "Vintage", "Pine & Warm Cream", True, "botanical_wreath", "#234133", "#B99457"),
        ("BSL-075", "Sikkim Monastery Lotus", "buddhist", "India", "Sikkim", "Northeast India", "Buddhist", "Floral", "Saffron Lotus & Sage", False, "buddhist_lotus", "#2F4A3D", "#D19544"),
        ("BSL-076", "Interfaith Harmony Wreath", "interfaith", "India", None, "Pan-India", "Interfaith", "Botanical", "Olive Sage & Gold", True, "botanical_wreath", "#173F35", "#C6A66B"),
        ("BSL-077", "Dual Culture Emerald Crest", "interfaith", "United Kingdom", None, "International", "Interfaith", "Luxury", "Deep Forest & Ivory", True, "art_deco_geo", "#173F35", "#C6A66B"),
        ("BSL-078", "Secular Editorial Serif", "secular", "India", None, "Pan-India", "Secular", "Elegant Typography", "Charcoal & Warm Ivory", False, "scandi_minimal", "#292B29", "#C6A66B"),
        ("BSL-079", "Save The Date Minimalist Foil", "minimal", "India", None, "Pan-India", "Secular", "Minimal", "Ivory & Champagne", False, "art_deco_geo", "#173F35", "#C6A66B"),
        ("BSL-080", "Carrara Marble & Gold", "marble", "Italy", None, "Europe", "Secular", "Marble", "Marble White & Brass", True, "art_deco_geo", "#2B3230", "#C6A66B"),
        ("BSL-081", "Emerald Marble Royale", "marble", "India", None, "Pan-India", "Hindu", "Marble", "Emerald Veined & Gold", True, "kasavu_gold", "#173F35", "#D0AF66"),
        ("BSL-082", "Pastel Peony Dream", "pastel", "United States", None, "North America", "Secular", "Pastel", "Dusty Rose & Ivory", False, "botanical_wreath", "#5B3B40", "#D8B9B4"),
        ("BSL-083", "Sage & Eucalyptus", "botanical", "Australia", None, "Oceania", "Secular", "Botanical", "Soft Sage & Cream", False, "botanical_wreath", "#2D4A3E", "#A8B5A0"),
        ("BSL-084", "Watercolour Lavender Fields", "watercolour", "France", None, "Europe", "Secular", "Watercolour", "Lavender & Limestone", True, "botanical_wreath", "#4B3B63", "#B9A5CE"),
        ("BSL-085", "Art Deco Gatsby Noir", "art-deco", "United States", None, "North America", "Secular", "Art Deco", "Obsidian & Foil Gold", True, "art_deco_geo", "#1E1F1E", "#D4B05A"),
        ("BSL-086", "Gold Foil Monogram Crest", "gold-foil", "India", None, "Pan-India", "Secular", "Gold Foil", "Deep Forest & Foil", True, "art_deco_geo", "#173F35", "#D4B263"),
        ("BSL-087", "Vintage Wax Seal Scroll", "vintage", "United Kingdom", None, "Europe", "Secular", "Vintage", "Burgundy Wax & Parchment", True, "botanical_wreath", "#68222B", "#C6A66B"),
        ("BSL-088", "Contemporary Split Card", "contemporary", "Singapore", None, "Asia", "Secular", "Contemporary", "Teal & Warm Sand", True, "scandi_minimal", "#1A4D4B", "#C6A66B"),
        ("BSL-089", "Kyoto Blossom Minimal", "minimalist-contemporary", "Japan", None, "Asia", "Secular", "Floral", "Sakura Blush & Ink", True, "botanical_wreath", "#383436", "#DFAEB3"),
        ("BSL-090", "Dubai Desert Gold", "destination-wedding", "UAE", None, "Middle East", "Muslim", "Luxury", "Sand Gold & Obsidian", True, "islamic_arabesque", "#292622", "#CFA854"),
        ("BSL-091", "Tuscany Olive Grove", "italian-luxury", "Italy", None, "Europe", "Secular", "Botanical", "Olive & Terracotta", True, "botanical_wreath", "#2E4632", "#C08457"),
        ("BSL-092", "Parisian Velvet Ribbon", "french-romance", "France", None, "Europe", "Secular", "Luxury", "Velvet Rose & Ivory", True, "botanical_wreath", "#5C2C36", "#C9A66B"),
        ("BSL-093", "Bali Tropical Frangipani", "destination-wedding", "Indonesia", None, "Asia", "Hindu", "Floral", "Tropical Leaf & Gold", True, "backwater_palms", "#1B4B3B", "#D1A44F"),
        ("BSL-094", "Maldives Horizon Ivory", "beach-wedding", "Maldives", None, "Asia", "Secular", "Minimal", "Turquoise & Linen", True, "backwater_palms", "#165C63", "#C6A66B"),
        ("BSL-095", "Napa Vineyard Evening", "rustic-western", "United States", None, "North America", "Secular", "Vintage", "Cabernet & Gold", True, "botanical_wreath", "#56202C", "#C6A66B"),
        ("BSL-096", "Swiss Alpine Glass", "destination-wedding", "Switzerland", None, "Europe", "Secular", "Minimal", "Ice Slate & Pine", True, "scandi_minimal", "#23363C", "#A8B5A0"),
        ("BSL-097", "Royal Heritage Nizam", "royal", "India", "Telangana", "South India", "Muslim", "Royal", "Emerald & Gilt", True, "mughal_arch", "#133C31", "#CEAA56"),
        ("BSL-098", "South Indian Brass Lamp", "south-indian", "India", "Kerala", "South India", "Hindu", "Traditional", "Brass Nilavilakku & Forest", True, "temple_arch", "#173F35", "#D1A347"),
        ("BSL-099", "Carnatic Melody Silk", "south-indian", "India", "Tamil Nadu", "South India", "Hindu", "Handcrafted", "Peacock & Maroon", True, "gopuram", "#631B2B", "#C9A148"),
        ("BSL-100", "Sangeet Midnight Spark", "contemporary", "India", None, "Pan-India", "Hindu", "Contemporary", "Midnight Teal & Gold", True, "art_deco_geo", "#143038", "#D8B45B"),
        ("BSL-101", "Haldi Marigold Glow", "floral", "India", None, "Pan-India", "Hindu", "Floral", "Turmeric Yellow & Forest", False, "pookalam_ring", "#1F4D3A", "#E0A422"),
        ("BSL-102", "Mehndi Henna Paisley", "handcrafted", "India", None, "Pan-India", "Interfaith", "Handcrafted", "Henna Olive & Gold", False, "kerala_mural", "#2A4B32", "#C6A66B"),
        ("BSL-103", "Church Choir Ivory", "christian", "India", "Kerala", "South India", "Christian", "Elegant Typography", "Ivory & Champagne", True, "chapel_arch", "#2A3F38", "#C6A66B"),
        ("BSL-104", "Modern Monogram Trio", "elegant-typography", "India", None, "Pan-India", "Secular", "Elegant Typography", "Forest & Gold Foil", False, "art_deco_geo", "#173F35", "#C6A66B"),
        ("BSL-105", "Grand Royal Mandate", "luxury", "India", None, "Pan-India", "Hindu", "Royal", "Ivory, Rose & Gold", True, "palace_arch", "#173F35", "#C6A66B"),
    ]

    for row in extra_specs:
        code, name, cat_slug, country, state, region, religion, style, color, is_prem, motif, primary, accent = row
        items.append(
            _tpl(
                code,
                name,
                cat_slug,
                country=country,
                state=state,
                region=region,
                religion=religion,
                style=style,
                color=color,
                is_premium=is_prem,
                motif=motif,
                primary=primary,
                accent=accent,
                popularity=78,
                price_minor=149900 if is_prem else 0,
                tradition_type="modern" if style in ("Minimal", "Contemporary", "Art Deco", "Marble") else "traditional",
                luxury_tier="royal" if style == "Royal" else ("budget" if not is_prem else "luxury"),
            )
        )

    return items
