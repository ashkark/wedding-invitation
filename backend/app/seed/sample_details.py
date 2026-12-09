"""Sample couple and date shown on a template's card artwork AND in its live demo, so every view matches.

The locale resolution and first-name lists mirror frontend/src/features/templates/demo/demoProfiles.ts
(resolveProfile / LOCALES). Keep the two in step when adding a culture.
"""
from __future__ import annotations

import re
from datetime import date, timedelta
from typing import Any

DEFAULT_COUPLE = "Ananya & Karthik"

FIRST_NAMES: dict[str, dict[str, list[str]]] = {
    "kerala": {"grooms": ["Arjun", "Vishnu", "Rahul", "Nikhil"], "brides": ["Meera", "Anjali", "Lakshmi", "Gayathri"]},
    "tamil": {"grooms": ["Karthik", "Pranav", "Surya", "Vignesh"], "brides": ["Divya", "Priya", "Keerthana", "Nandhini"]},
    "telugu": {"grooms": ["Sai Krishna", "Venkat", "Rohit", "Charan"], "brides": ["Sravani", "Harika", "Lasya", "Bhavana"]},
    "kannada": {"grooms": ["Abhishek", "Manjunath", "Kiran", "Sharath"], "brides": ["Sneha", "Pooja", "Kavya", "Rashmi"]},
    "bengali": {"grooms": ["Arnab", "Sayan", "Rohan", "Debojit"], "brides": ["Ananya", "Riya", "Ishani", "Moumita"]},
    "north": {"grooms": ["Aditya", "Rohan", "Kunal", "Siddharth"], "brides": ["Aishwarya", "Neha", "Tanvi", "Shreya"]},
    "marathi": {"grooms": ["Aniket", "Omkar", "Sahil", "Tejas"], "brides": ["Sayali", "Gauri", "Rutuja", "Pradnya"]},
    "gujarati": {"grooms": ["Harsh", "Jay", "Parth", "Dhruv"], "brides": ["Krupa", "Hetal", "Riddhi", "Nidhi"]},
    "punjabi": {"grooms": ["Harjot", "Gurpreet", "Arjan", "Manveer"], "brides": ["Simran", "Harleen", "Jasleen", "Navneet"]},
    "goan": {"grooms": ["Joel", "Ryan", "Aaron", "Clive"], "brides": ["Alisha", "Sonia", "Melissa", "Tanya"]},
    "syrian_christian": {"grooms": ["Jacob", "Abraham", "Thomas", "Mathew"], "brides": ["Anna", "Mariam", "Susan", "Elizabeth"]},
    "indian_muslim": {"grooms": ["Ayaan", "Faizan", "Imran", "Rehan"], "brides": ["Zara", "Ayesha", "Sana", "Mehreen"]},
    "gulf": {"grooms": ["Omar", "Khalid", "Yousef", "Hamdan"], "brides": ["Layla", "Noura", "Mariam", "Fatima"]},
    "chinese": {"grooms": ["Wei", "Jun", "Hao", "Ming"], "brides": ["Mei", "Xin", "Ling", "Yan"]},
    "vietnamese": {"grooms": ["Minh", "Huy", "Khoa", "Nam"], "brides": ["Lan", "Linh", "Thảo", "Mai"]},
    "japanese": {"grooms": ["Haruto", "Ren", "Daiki", "Sota"], "brides": ["Yui", "Sakura", "Aoi", "Hana"]},
    "thai": {"grooms": ["Krit", "Nattapong", "Pong", "Arthit"], "brides": ["Ploy", "Nok", "Fah", "Mali"]},
    "sikkim": {"grooms": ["Tenzing", "Karma", "Pema", "Sonam"], "brides": ["Dolma", "Yangchen", "Diki", "Choden"]},
    "india_modern": {"grooms": ["Kabir", "Vivaan", "Aarav", "Ishaan"], "brides": ["Tara", "Myra", "Naina", "Anaya"]},
    "us": {"grooms": ["Ethan", "Lucas", "Noah", "Daniel"], "brides": ["Olivia", "Emma", "Grace", "Hannah"]},
    "uk": {"grooms": ["Oliver", "Harry", "George", "Thomas"], "brides": ["Charlotte", "Amelia", "Sophie", "Isla"]},
    "australia": {"grooms": ["Jack", "Liam", "Cooper", "Mitchell"], "brides": ["Chloe", "Ruby", "Matilda", "Zoe"]},
    "france": {"grooms": ["Louis", "Hugo", "Antoine", "Julien"], "brides": ["Camille", "Léa", "Chloé", "Juliette"]},
    "italy": {"grooms": ["Marco", "Luca", "Alessandro", "Matteo"], "brides": ["Giulia", "Francesca", "Chiara", "Sofia"]},
    "austria": {"grooms": ["Maximilian", "Felix", "Leopold", "Jakob"], "brides": ["Sophie", "Anna", "Valentina", "Elisabeth"]},
    "greece": {"grooms": ["Nikos", "Giorgos", "Dimitris", "Alexandros"], "brides": ["Eleni", "Maria", "Katerina", "Sofia"]},
    "sweden": {"grooms": ["Erik", "Oscar", "Axel", "Gustav"], "brides": ["Elsa", "Astrid", "Freja", "Maja"]},
    "mexico": {"grooms": ["Javier", "Diego", "Santiago", "Mateo"], "brides": ["Paola", "Valeria", "Camila", "Sofía"]},
    "kenya": {"grooms": ["Brian", "Kevin", "Daniel", "Collins"], "brides": ["Wanjiku", "Akinyi", "Njeri", "Achieng"]},
}


def js_hash(s: str) -> int:
    """FNV-1a, bit-for-bit the same as hash() in demoProfiles.ts."""

    def i32(v: int) -> int:
        v &= 0xFFFFFFFF
        return v - 0x100000000 if v & 0x80000000 else v

    h = i32(2166136261)
    for ch in s:
        h = i32(h ^ ord(ch))
        h = i32(h * 16777619)
    return abs(h)


def resolve_locale(t: dict[str, Any]) -> str:
    """Port of resolveProfile() (locale part)."""
    rel = (t.get("religion") or "").lower()
    country = (t.get("country") or "").lower()
    state = (t.get("state") or "").lower()
    region = (t.get("region") or "").lower()
    style = (t.get("style") or "").lower()
    slug = t.get("slug") or ""
    name = f"{t.get('name', '')} {slug}".lower()

    if country == "india":
        if rel == "sikh":
            return "punjabi"
        if rel == "jain":
            return "gujarati"
        if rel == "muslim":
            return "indian_muslim"
        if rel == "buddhist":
            return "sikkim"
        if rel == "christian":
            return "goan" if state == "goa" or region == "west india" else "syrian_christian"
        if rel in ("interfaith", "secular"):
            return "goan" if state == "goa" else "india_modern"
        south = {"kerala": "kerala", "tamil nadu": "tamil", "telangana": "telugu", "andhra pradesh": "telugu", "karnataka": "kannada"}
        if state in south:
            return south[state]
        if state in ("west bengal", "odisha", "assam") or region == "east india":
            return "bengali"
        if state == "punjab":
            return "north"
        if state == "maharashtra":
            return "marathi"
        if state == "gujarat":
            return "gujarati"
        if region == "south india":
            return ["kerala", "tamil", "telugu", "kannada"][js_hash(slug) % 4]
        return "north"

    if rel == "muslim" or style == "arabic" or region == "middle east" or country == "uae":
        if "wanderer" in name or "nomad" in name:
            return "us"
        return "gulf"
    if country == "japan" or "sakura" in name:
        return "japanese"
    if any(k in name for k in ("heritage-bride", "imperial-robe", "mountain-weave")):
        return "vietnamese"
    if rel == "buddhist" or "kamal" in name:
        return "thai"
    if region == "asia" or "dragon" in style or (style == "traditional" and region != "europe"):
        return "chinese"
    simple = {"mexico": "mexico", "kenya": "kenya", "france": "france", "italy": "italy", "austria": "austria",
              "switzerland": "austria", "greece": "greece", "sweden": "sweden", "united kingdom": "uk", "australia": "australia"}
    if country == "kenya" or region == "africa":
        return "kenya"
    if country in simple:
        return simple[country]
    if rel == "christian":
        return "uk" if region == "europe" else "us"
    if region == "europe":
        return ["france", "italy", "uk", "austria"][js_hash(slug) % 4]
    return "us"


def sample_details(t: dict[str, Any]) -> dict[str, str]:
    """{"bride", "groom", "date"} for a template spec; curated catalogue couples ("Bride & Groom") win."""
    slug = t.get("slug") or ""
    seed = js_hash(slug)
    couple = t.get("sample_couple") or DEFAULT_COUPLE
    if couple != DEFAULT_COUPLE and " & " in couple:
        bride, groom = (p.strip() for p in couple.split(" & ", 1))
    else:
        names = FIRST_NAMES[resolve_locale(t)]
        groom = names["grooms"][seed % len(names["grooms"])]
        bride = names["brides"][(seed + 7) % len(names["brides"])]
    # A Saturday between March and November 2027, fixed per template so the card and the demo agree.
    d = date(2027, 3, 6) + timedelta(weeks=seed % 36)
    return {"bride": bride, "groom": groom, "date": d.isoformat()}


def date_label(iso: str) -> str:
    d = date.fromisoformat(iso)
    return f"{d.strftime('%B')} {d.day}, {d.year}"
