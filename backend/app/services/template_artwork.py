"""Bespoke painterly & SVG artwork composer producing unique textured design assets per template."""

import base64
from functools import lru_cache
import html
import io
from pathlib import Path
from typing import Any

from PIL import Image, ImageChops, ImageEnhance

BACKGROUNDS_DIR = Path(__file__).resolve().parent.parent / "assets" / "backgrounds"

MOTIF_TO_BG: dict[str, str] = {
    "kasavu_gold": "kerala_kasavu",
    "backwater_palms": "kerala_kasavu",
    "kerala_mural": "kerala_mural",
    "pookalam_ring": "kerala_pookalam",
    "phulkari_diamond": "kerala_pookalam",
    "bandhani_dots": "kerala_pookalam",
    "sunflower_wreath": "kerala_pookalam",
    "temple_arch": "south_indian_mandap",
    "gopuram": "south_indian_mandap",
    "ganesh_kalash": "south_indian_mandap",
    "radha_krishna_flute": "south_indian_mandap",
    "hindu_mandala": "south_indian_mandap",
    "jain_ahimsa_lotus": "south_indian_mandap",
    "sikh_anand": "south_indian_mandap",
    "palace_arch": "indian_palace_mahal",
    "mughal_arch": "indian_palace_mahal",
    "maratha_arch": "indian_palace_mahal",
    "islamic_arabesque": "indian_palace_mahal",
    "qasr_arabesque": "indian_palace_mahal",
    "magnolia_arch": "jasmine_botanical",
    "scandi_minimal": "minimalism_envelope",
    "art_deco_geo": "minimalism_envelope",
    "ny_editorial": "minimalism_envelope",
    "lace_filigree": "applique_lace",
    "chapel_arch": "applique_lace",
    "christian_cross": "applique_lace",
    "silk_ribbon": "silk_ribbon",
    "lotus_cusp": "lotus_pond",
    "buddhist_lotus": "lotus_pond",
    "porcelain_toile": "porcelain_toile",
    "heritage_brocade": "kerala_mural",
    "double_happiness_seal": "kerala_mural",
    "dragon_phoenix_crest": "kerala_mural",
    "botanical_wreath": "glass_garden",
    "boho_pampas": "jasmine_botanical",
}


def _hex_to_rgb(hex_str: str) -> tuple[int, int, int]:
    cleaned = hex_str.strip().lstrip("#")
    if len(cleaned) == 3:
        cleaned = "".join(c * 2 for c in cleaned)
    if len(cleaned) != 6:
        return (23, 63, 53)
    return (int(cleaned[0:2], 16), int(cleaned[2:4], 16), int(cleaned[4:6], 16))


@lru_cache(maxsize=24)
def _load_master_image(bg_name: str, size_suffix: str) -> Image.Image | None:
    path = BACKGROUNDS_DIR / f"{bg_name}{size_suffix}.webp"
    if not path.exists():
        fallback = BACKGROUNDS_DIR / f"jasmine_botanical{size_suffix}.webp"
        if not fallback.exists():
            return None
        path = fallback
    return Image.open(path).convert("RGB")


def _render_tinted_webp(bg_name: str, primary_hex: str, is_dark_mood: bool, embed_small: bool) -> bytes:
    """Color-harmonize a master painted texture to match the template palette cleanly."""
    suffix = "_sm" if embed_small else ""
    base = _load_master_image(bg_name, suffix)
    if base is None:
        w, h = (360, 480) if embed_small else (720, 960)
        solid = Image.new("RGB", (w, h), _hex_to_rgb(primary_hex))
        buf = io.BytesIO()
        solid.save(buf, format="WEBP", quality=72)
        return buf.getvalue()

    img = base.copy()
    p_rgb = _hex_to_rgb(primary_hex)
    tint_layer = Image.new("RGB", img.size, p_rgb)

    if is_dark_mood:
        multiplied = ImageChops.multiply(img, tint_layer)
        img = Image.blend(img, multiplied, 0.52)
        img = ImageEnhance.Contrast(img).enhance(1.08)
    else:
        soft_washed = ImageChops.soft_light(img, tint_layer)
        img = Image.blend(img, soft_washed, 0.24)
        img = ImageEnhance.Color(img).enhance(1.06)

    buf = io.BytesIO()
    img.save(buf, format="WEBP", quality=64 if embed_small else 80)
    return buf.getvalue()


def _resolve_bg_name(spec: dict[str, Any]) -> str:
    slug = spec["slug"]
    motif = spec["design_config"].get("motif", "botanical_wreath")
    explicit = spec["design_config"].get("background")
    if explicit:
        return explicit
    if "royal" in slug or "baroque" in slug or "chateau" in slug or "crystal-floral" in slug or "florence" in slug:
        return "royal_european"
    if "spring-garden" in slug or "english-rose" in slug:
        return "glass_garden"
    if "jasmine" in slug:
        return "jasmine_botanical"
    if "minimal" in slug or "marble" in slug or "silk-flora" in slug:
        return "minimalism_envelope"
    if "mandap" in slug or "temple" in slug or "ganesh" in slug:
        return "south_indian_mandap"
    if "mahal" in slug or "rajwada" in slug or "santorini" in slug or "qasr" in slug or "saraya" in slug:
        return "indian_palace_mahal"
    if "silk-ribbon" in slug or "cherry-blossom" in slug or "calla-lily" in slug:
        return "silk_ribbon"
    if "lace" in slug or "chapel" in slug:
        return "applique_lace"
    if "porcelain" in slug or "folk-floral" in slug:
        return "porcelain_toile"
    if "lotus" in slug:
        return "lotus_pond"
    return MOTIF_TO_BG.get(motif, "jasmine_botanical")


def _is_dark_variant(spec: dict[str, Any]) -> bool:
    """Only the light theme ships for now: every template renders on light paper with colored ink."""
    return False


def _motif_svg_fragment(motif: str, primary: str, accent: str, secondary: str) -> str:
    """Return culturally respectful, motif-specific SVG centerpiece geometry."""
    if motif in ("kasavu_gold", "backwater_palms"):
        return f"""
        <g transform="translate(240,145)">
          <path d="M-85,12 Q0,-34 85,12" fill="none" stroke="{accent}" stroke-width="2.5"/>
          <path d="M-60,20 Q0,-16 60,20" fill="none" stroke="{primary}" stroke-width="1.4"/>
          <circle cx="0" cy="-14" r="14" fill="none" stroke="{accent}" stroke-width="2"/>
          <path d="M-8,-14 Q0,-26 8,-14 Q0,-2 -8,-14 Z" fill="{accent}" opacity="0.85"/>
        </g>"""
    if motif in ("magnolia_arch", "silk_ribbon", "lace_filigree"):
        return f"""
        <g transform="translate(240,145)">
          <path d="M-76,34 L-76,-14 Q0,-68 76,-14 L76,34" fill="none" stroke="{accent}" stroke-width="2"/>
          <circle cx="0" cy="-42" r="13" fill="{primary}" opacity="0.9"/>
          <path d="M-8,-42 L8,-42 M0,-50 L0,-34" stroke="{secondary}" stroke-width="2"/>
        </g>"""
    if motif in ("double_happiness_seal", "dragon_phoenix_crest", "heritage_brocade"):
        return f"""
        <g transform="translate(240,145)">
          <circle r="34" fill="none" stroke="{accent}" stroke-width="2.5"/>
          <circle r="26" fill="none" stroke="{secondary}" stroke-width="1.4"/>
          <rect x="-15" y="-15" width="30" height="30" rx="4" fill="none" stroke="{accent}" stroke-width="2"/>
        </g>"""
    if motif in ("porcelain_toile", "qasr_arabesque", "islamic_arabesque", "mughal_arch"):
        return f"""
        <g transform="translate(240,145)">
          <path d="M-78,30 Q-78,-34 0,-56 Q78,-34 78,30" fill="none" stroke="{accent}" stroke-width="2.2"/>
          <circle cx="0" cy="-16" r="16" fill="none" stroke="{primary}" stroke-width="1.6"/>
          <polygon points="0,-30 12,-16 0,-2 -12,-16" fill="{accent}" opacity="0.85"/>
        </g>"""
    if motif in ("kerala_mural", "pookalam_ring", "phulkari_diamond", "bandhani_dots", "sunflower_wreath"):
        petals = "".join(
            f'<ellipse cx="0" cy="-26" rx="7" ry="18" fill="{accent if i % 2 == 0 else primary}" opacity="0.72" transform="rotate({i * 30})"/>'
            for i in range(12)
        )
        return f'<g transform="translate(240,145)">{petals}<circle r="12" fill="{secondary}" stroke="{accent}" stroke-width="2"/></g>'
    if motif in ("temple_arch", "gopuram", "palace_arch", "maratha_arch"):
        return f"""
        <g transform="translate(240,150)">
          <path d="M-88,32 L-88,-8 Q-88,-42 -46,-46 L0,-72 L46,-46 Q88,-42 88,-8 L88,32" fill="none" stroke="{accent}" stroke-width="2.2"/>
          <polygon points="0,-86 6,-72 -6,-72" fill="{accent}"/>
        </g>"""
    if motif in ("hindu_mandala", "ganesh_kalash", "radha_krishna_flute", "jain_ahimsa_lotus", "buddhist_lotus", "lotus_cusp"):
        rays = "".join(
            f'<path d="M0,-34 L6,-15 L-6,-15 Z" fill="{accent}" opacity="0.8" transform="rotate({i * 45})"/>'
            for i in range(8)
        )
        return f'<g transform="translate(240,145)">{rays}<circle r="20" fill="none" stroke="{primary}" stroke-width="1.6"/><circle r="9" fill="{accent}" opacity="0.9"/></g>'
    return f"""
    <g transform="translate(240,145)">
      <path d="M-70,8 C-36,-32 -16,-32 0,0 C16,-32 36,-32 70,8" fill="none" stroke="{accent}" stroke-width="2"/>
      <circle cx="0" cy="-20" r="10" fill="{primary}" opacity="0.88"/>
      <circle cx="0" cy="-20" r="4.5" fill="{secondary}"/>
    </g>"""


def _border_svg_fragment(border_style: str, primary: str, accent: str, w: int, h: int) -> str:
    if border_style == "kasavu_stripe":
        return f"""
        <rect x="14" y="14" width="{w-28}" height="{h-28}" rx="12" fill="none" stroke="{accent}" stroke-width="4.5"/>
        <rect x="23" y="23" width="{w-46}" height="{h-46}" rx="8" fill="none" stroke="{primary}" stroke-width="1.5"/>"""
    if border_style == "minimal_hairline":
        return f"""
        <rect x="22" y="22" width="{w-44}" height="{h-44}" fill="none" stroke="{accent}" stroke-width="1.3" opacity="0.75"/>"""
    return f"""
    <rect x="16" y="16" width="{w-32}" height="{h-32}" rx="14" fill="none" stroke="{accent}" stroke-width="2.2"/>
    <rect x="24" y="24" width="{w-48}" height="{h-48}" rx="10" fill="none" stroke="{primary}" stroke-width="1.2" opacity="0.6"/>"""


def generate_template_svg_bundle(spec: dict[str, Any]) -> dict[str, bytes]:
    """Generate vivid watercolor/palace/heritage background WebP + composited SVG card previews."""
    name = html.escape(spec["name"])
    subtitle = html.escape(spec.get("subtitle_sample", "Together With Our Families"))
    sample_couple = html.escape(spec.get("sample_couple", "Ananya & Karthik"))
    date_label = html.escape(spec.get("sample_date", "December 18, 2026"))
    region_badge = html.escape(spec.get("state") or spec.get("region") or spec["country"])

    pal = spec["palette"]
    primary = pal["primary_hex"]
    secondary = pal["secondary_hex"]
    accent = pal["accent_hex"]
    bg = pal["background_hex"]
    text = pal["text_hex"]
    motif = spec["design_config"].get("motif", "botanical_wreath")
    border_style = spec["design_config"].get("border_style", "double_royal")
    heading_font = spec["design_config"].get("heading_font", "Cormorant Garamond, Georgia, serif")
    body_font = spec["design_config"].get("body_font", "Plus Jakarta Sans, sans-serif")

    bg_name = _resolve_bg_name(spec)
    dark_mood = _is_dark_variant(spec)

    full_bg_webp = _render_tinted_webp(bg_name, primary, dark_mood, embed_small=False)
    sm_bg_webp = _render_tinted_webp(bg_name, primary, dark_mood, embed_small=True)
    b64_bg = base64.b64encode(sm_bg_webp).decode("ascii")
    bg_data_uri = f"data:image/webp;base64,{b64_bg}"

    # Scrim & text ink polarity tuned so couple names & dates always read crisply over imagery
    scrim_fill = primary if dark_mood else bg
    scrim_opacity = "0.72" if dark_mood else "0.78"
    title_ink = "#FBF7EE" if dark_mood else primary
    body_ink = "#EDE5D5" if dark_mood else text

    motif_frag = _motif_svg_fragment(motif, title_ink, accent, secondary)
    thumb_border = _border_svg_fragment(border_style, title_ink, accent, 480, 640)

    thumbnail = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 640" width="480" height="640">
      <image href="{bg_data_uri}" x="0" y="0" width="480" height="640" preserveAspectRatio="xMidYMid slice"/>
      <rect x="60" y="96" width="360" height="444" rx="22" fill="{scrim_fill}" opacity="{scrim_opacity}" stroke="{accent}" stroke-width="1.4"/>
      {thumb_border}
      <text x="240" y="84" text-anchor="middle" font-family="{body_font}" font-size="10.5" font-weight="600" letter-spacing="3.2" fill="{title_ink}">{region_badge.upper()}</text>
      {motif_frag}
      <text x="240" y="252" text-anchor="middle" font-family="{body_font}" font-size="11.5" letter-spacing="2.2" fill="{body_ink}" opacity="0.88">{subtitle.upper()}</text>
      <text x="240" y="314" text-anchor="middle" font-family="{heading_font}" font-size="37" font-weight="600" fill="{title_ink}">{sample_couple}</text>
      <line x1="150" y1="340" x2="330" y2="340" stroke="{accent}" stroke-width="1.6"/>
      <text x="240" y="374" text-anchor="middle" font-family="{body_font}" font-size="13.5" letter-spacing="1.4" fill="{body_ink}">{date_label}</text>
      <rect x="92" y="408" width="296" height="66" rx="12" fill="{scrim_fill}" stroke="{accent}" stroke-width="1" opacity="0.92"/>
      <text x="240" y="438" text-anchor="middle" font-family="{heading_font}" font-size="20" font-weight="600" fill="{title_ink}">{name}</text>
      <text x="240" y="460" text-anchor="middle" font-family="{body_font}" font-size="11" fill="{body_ink}" opacity="0.82">Maps · RSVP · Gallery · Music</text>
      <rect x="165" y="492" width="150" height="32" rx="16" fill="{accent if dark_mood else primary}"/>
      <text x="240" y="513" text-anchor="middle" font-family="{body_font}" font-size="11.5" font-weight="600" fill="{primary if dark_mood else bg}">OPEN INVITE</text>
    </svg>"""

    desk_border = _border_svg_fragment(border_style, title_ink, accent, 1200, 760)
    desktop_preview = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 760" width="1200" height="760">
      <image href="{bg_data_uri}" x="0" y="0" width="1200" height="760" preserveAspectRatio="xMidYMid slice"/>
      <rect x="130" y="64" width="940" height="632" rx="26" fill="{scrim_fill}" opacity="{scrim_opacity}" stroke="{accent}" stroke-width="1.5"/>
      {desk_border}
      <g transform="translate(360, 26)">{motif_frag}</g>
      <text x="600" y="102" text-anchor="middle" font-family="{body_font}" font-size="13.5" letter-spacing="4" fill="{title_ink}">{region_badge.upper()} · {html.escape(spec['code'])}</text>
      <text x="600" y="305" text-anchor="middle" font-family="{heading_font}" font-size="64" font-weight="600" fill="{title_ink}">{sample_couple}</text>
      <text x="600" y="356" text-anchor="middle" font-family="{body_font}" font-size="17" letter-spacing="2" fill="{body_ink}">{date_label} · {subtitle}</text>
      <rect x="180" y="420" width="260" height="190" rx="14" fill="{scrim_fill}" stroke="{accent}" stroke-width="1.2" opacity="0.92"/>
      <text x="310" y="480" text-anchor="middle" font-family="{heading_font}" font-size="24" fill="{title_ink}">Ceremony</text>
      <text x="310" y="518" text-anchor="middle" font-family="{body_font}" font-size="14" fill="{body_ink}">Sacred Morning Hours</text>
      <rect x="470" y="420" width="260" height="190" rx="14" fill="{accent if dark_mood else primary}" stroke="{accent}" stroke-width="1.2"/>
      <text x="600" y="480" text-anchor="middle" font-family="{heading_font}" font-size="24" fill="{primary if dark_mood else bg}">{name}</text>
      <text x="600" y="520" text-anchor="middle" font-family="{body_font}" font-size="14" fill="{primary if dark_mood else accent}">Live Countdown &amp; RSVP</text>
      <rect x="760" y="420" width="260" height="190" rx="14" fill="{scrim_fill}" stroke="{accent}" stroke-width="1.2" opacity="0.92"/>
      <text x="890" y="480" text-anchor="middle" font-family="{heading_font}" font-size="24" fill="{title_ink}">Reception</text>
      <text x="890" y="518" text-anchor="middle" font-family="{body_font}" font-size="14" fill="{body_ink}">Evening Celebration</text>
    </svg>"""

    mob_border = _border_svg_fragment(border_style, title_ink, accent, 430, 840)
    mobile_preview = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 430 840" width="430" height="840">
      <image href="{bg_data_uri}" x="0" y="0" width="430" height="840" preserveAspectRatio="xMidYMid slice"/>
      <rect x="38" y="88" width="354" height="660" rx="22" fill="{scrim_fill}" opacity="{scrim_opacity}" stroke="{accent}" stroke-width="1.4"/>
      {mob_border}
      <g transform="translate(-25, 32)">{motif_frag}</g>
      <text x="215" y="290" text-anchor="middle" font-family="{heading_font}" font-size="36" fill="{title_ink}">{sample_couple}</text>
      <text x="215" y="336" text-anchor="middle" font-family="{body_font}" font-size="13" fill="{body_ink}">{date_label}</text>
      <rect x="60" y="392" width="310" height="136" rx="14" fill="{scrim_fill}" stroke="{accent}" stroke-width="1.2" opacity="0.92"/>
      <text x="215" y="446" text-anchor="middle" font-family="{heading_font}" font-size="22" fill="{title_ink}">{name}</text>
      <text x="215" y="482" text-anchor="middle" font-family="{body_font}" font-size="12" fill="{body_ink}">Mobile-First Digital Card</text>
      <rect x="60" y="556" width="310" height="118" rx="14" fill="{accent if dark_mood else primary}"/>
      <text x="215" y="610" text-anchor="middle" font-family="{heading_font}" font-size="20" fill="{primary if dark_mood else bg}">RSVP &amp; Directions</text>
      <text x="215" y="640" text-anchor="middle" font-family="{body_font}" font-size="12" fill="{primary if dark_mood else accent}">Tap for Google Maps &amp; Wishes</text>
    </svg>"""

    border_svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800" width="600" height="800">
      {_border_svg_fragment(border_style, primary, accent, 600, 800)}
    </svg>"""

    motif_only_svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 280" width="480" height="280">
      {motif_frag}
    </svg>"""

    return {
        "thumbnail": thumbnail.encode("utf-8"),
        "desktop_preview": desktop_preview.encode("utf-8"),
        "mobile_preview": mobile_preview.encode("utf-8"),
        "background_webp": full_bg_webp,
        "border": border_svg.encode("utf-8"),
        "motif": motif_only_svg.encode("utf-8"),
    }
