"""Bespoke SVG artwork generator producing unique design assets and previews per template."""

import html
from typing import Any


def _motif_svg_fragment(motif: str, primary: str, accent: str, secondary: str) -> str:
    """Return culturally respectful, motif-specific SVG centerpiece geometry."""
    if motif in ("kasavu_gold", "backwater_palms"):
        return f"""
        <g transform="translate(240,145)">
          <path d="M-85,12 Q0,-34 85,12" fill="none" stroke="{accent}" stroke-width="2.5"/>
          <path d="M-60,20 Q0,-16 60,20" fill="none" stroke="{primary}" stroke-width="1.4"/>
          <circle cx="0" cy="-14" r="14" fill="none" stroke="{accent}" stroke-width="2"/>
          <path d="M-8,-14 Q0,-26 8,-14 Q0,-2 -8,-14 Z" fill="{accent}" opacity="0.85"/>
          <path d="M-40,4 Q-20,-12 0,4 Q20,-12 40,4" fill="none" stroke="{primary}" stroke-width="1.5"/>
        </g>"""
    if motif in ("kerala_mural", "pookalam_ring", "phulkari_diamond", "bandhani_dots"):
        petals = "".join(
            f'<ellipse cx="0" cy="-28" rx="8" ry="20" fill="{accent if i % 2 == 0 else primary}" opacity="0.72" transform="rotate({i * 30})"/>'
            for i in range(12)
        )
        return f'<g transform="translate(240,145)">{petals}<circle r="14" fill="{secondary}" stroke="{accent}" stroke-width="2"/><circle r="6" fill="{primary}"/></g>'
    if motif in ("temple_arch", "gopuram", "palace_arch", "maratha_arch"):
        return f"""
        <g transform="translate(240,150)">
          <path d="M-95,35 L-95,-10 Q-95,-45 -50,-48 L0,-76 L50,-48 Q95,-45 95,-10 L95,35" fill="none" stroke="{accent}" stroke-width="2.4"/>
          <path d="M-78,35 L-78,-6 Q-78,-35 -42,-38 L0,-60 L42,-38 Q78,-35 78,-6 L78,35" fill="none" stroke="{primary}" stroke-width="1.3"/>
          <polygon points="0,-90 6,-76 -6,-76" fill="{accent}"/>
        </g>"""
    if motif in ("hindu_mandala", "ganesh_kalash", "radha_krishna_flute", "jain_ahimsa_lotus", "buddhist_lotus"):
        rays = "".join(
            f'<path d="M0,-38 L7,-16 L-7,-16 Z" fill="{accent}" opacity="0.78" transform="rotate({i * 45})"/>'
            for i in range(8)
        )
        return f'<g transform="translate(240,145)">{rays}<circle r="24" fill="none" stroke="{primary}" stroke-width="1.8"/><circle r="11" fill="{accent}" opacity="0.85"/></g>'
    if motif in ("islamic_arabesque", "mughal_arch"):
        return f"""
        <g transform="translate(240,145)">
          <rect x="-24" y="-24" width="48" height="48" fill="none" stroke="{accent}" stroke-width="2"/>
          <rect x="-24" y="-24" width="48" height="48" fill="none" stroke="{accent}" stroke-width="2" transform="rotate(45)"/>
          <circle r="16" fill="none" stroke="{primary}" stroke-width="1.6"/>
          <circle r="5" fill="{accent}"/>
        </g>"""
    if motif in ("christian_cross", "chapel_arch"):
        return f"""
        <g transform="translate(240,145)">
          <path d="M-70,34 L-70,-18 Q0,-64 70,-18 L70,34" fill="none" stroke="{accent}" stroke-width="2"/>
          <line x1="0" y1="-34" x2="0" y2="10" stroke="{primary}" stroke-width="2.6"/>
          <line x1="-15" y1="-16" x2="15" y2="-16" stroke="{primary}" stroke-width="2.6"/>
          <circle cx="-18" cy="4" r="4" fill="{accent}" opacity="0.7"/>
          <circle cx="18" cy="4" r="4" fill="{accent}" opacity="0.7"/>
        </g>"""
    if motif in ("sikh_anand",):
        return f"""
        <g transform="translate(240,145)">
          <path d="M-72,22 Q0,-45 72,22" fill="none" stroke="{accent}" stroke-width="2.4"/>
          <circle r="20" fill="none" stroke="{primary}" stroke-width="2"/>
          <circle r="8" fill="{accent}"/>
        </g>"""
    if motif in ("art_deco_geo", "ny_editorial", "scandi_minimal"):
        return f"""
        <g transform="translate(240,145)">
          <polygon points="0,-40 52,0 0,40 -52,0" fill="none" stroke="{accent}" stroke-width="2"/>
          <polygon points="0,-28 36,0 0,28 -36,0" fill="none" stroke="{primary}" stroke-width="1.2"/>
          <line x1="-80" y1="0" x2="80" y2="0" stroke="{accent}" stroke-width="0.9" opacity="0.6"/>
        </g>"""
    # Floral / Botanical / Chateau / Baroque / Watercolor default
    return f"""
    <g transform="translate(240,145)">
      <path d="M-75,8 C-40,-34 -18,-34 0,0 C18,-34 40,-34 75,8" fill="none" stroke="{primary}" stroke-width="2"/>
      <circle cx="-36" cy="-14" r="8" fill="{accent}" opacity="0.78"/>
      <circle cx="36" cy="-14" r="8" fill="{accent}" opacity="0.78"/>
      <circle cx="0" cy="-22" r="11" fill="{primary}" opacity="0.85"/>
      <circle cx="0" cy="-22" r="5" fill="{secondary}"/>
    </g>"""


def _border_svg_fragment(border_style: str, primary: str, accent: str, w: int, h: int) -> str:
    if border_style == "kasavu_stripe":
        return f"""
        <rect x="14" y="14" width="{w-28}" height="{h-28}" rx="12" fill="none" stroke="{accent}" stroke-width="5"/>
        <rect x="24" y="24" width="{w-48}" height="{h-48}" rx="8" fill="none" stroke="{primary}" stroke-width="2"/>
        <line x1="14" y1="{h-42}" x2="{w-14}" y2="{h-42}" stroke="{accent}" stroke-width="6"/>
        <line x1="14" y1="{h-32}" x2="{w-14}" y2="{h-32}" stroke="{primary}" stroke-width="2"/>"""
    if border_style == "scallop_arch":
        return f"""
        <rect x="16" y="16" width="{w-32}" height="{h-32}" rx="20" fill="none" stroke="{primary}" stroke-width="2.5"/>
        <path d="M 40,42 L {w-40},42 M 40,{h-42} L {w-40},{h-42}" stroke="{accent}" stroke-width="2" stroke-dasharray="8 6"/>
        <circle cx="34" cy="34" r="6" fill="{accent}"/><circle cx="{w-34}" cy="34" r="6" fill="{accent}"/>
        <circle cx="34" cy="{h-34}" r="6" fill="{accent}"/><circle cx="{w-34}" cy="{h-34}" r="6" fill="{accent}"/>"""
    if border_style == "minimal_hairline":
        return f"""
        <rect x="24" y="24" width="{w-48}" height="{h-48}" fill="none" stroke="{primary}" stroke-width="1.2" opacity="0.45"/>
        <rect x="32" y="32" width="{w-64}" height="{h-64}" fill="none" stroke="{accent}" stroke-width="1"/>"""
    return f"""
    <rect x="16" y="16" width="{w-32}" height="{h-32}" rx="10" fill="none" stroke="{primary}" stroke-width="2.5"/>
    <rect x="24" y="24" width="{w-48}" height="{h-48}" rx="6" fill="none" stroke="{accent}" stroke-width="1.4"/>"""


def generate_template_svg_bundle(spec: dict[str, Any]) -> dict[str, bytes]:
    """Generate distinct SVG artwork assets (thumbnail, desktop, mobile, background, border, motif)."""
    name = html.escape(spec["name"])
    subtitle = html.escape(spec.get("subtitle_sample", "Cordially Invite You To Celebrate"))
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

    pattern_id = f"pat_{spec['code'].lower().replace('-', '_')}"
    bg_pattern = f"""
    <defs>
      <pattern id="{pattern_id}" width="48" height="48" patternUnits="userSpaceOnUse">
        <circle cx="24" cy="24" r="1.4" fill="{accent}" opacity="0.22"/>
        <path d="M0,24 L48,24 M24,0 L24,48" stroke="{primary}" stroke-width="0.35" opacity="0.08"/>
      </pattern>
      <linearGradient id="grad_{pattern_id}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="{bg}"/>
        <stop offset="100%" stop-color="{secondary}"/>
      </linearGradient>
    </defs>"""

    motif_frag = _motif_svg_fragment(motif, primary, accent, secondary)
    thumb_border = _border_svg_fragment(border_style, primary, accent, 480, 640)
    thumbnail = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 640" width="480" height="640">
      {bg_pattern}
      <rect width="480" height="640" fill="url(#grad_{pattern_id})"/>
      <rect width="480" height="640" fill="url(#{pattern_id})"/>
      {thumb_border}
      <text x="240" y="76" text-anchor="middle" font-family="{body_font}" font-size="11" letter-spacing="3.2" fill="{primary}" opacity="0.85">{region_badge.upper()}</text>
      {motif_frag}
      <text x="240" y="255" text-anchor="middle" font-family="{body_font}" font-size="12" letter-spacing="2.4" fill="{text}" opacity="0.72">{subtitle.upper()}</text>
      <text x="240" y="318" text-anchor="middle" font-family="{heading_font}" font-size="38" font-weight="600" fill="{primary}">{sample_couple}</text>
      <line x1="150" y1="346" x2="330" y2="346" stroke="{accent}" stroke-width="1.5"/>
      <text x="240" y="382" text-anchor="middle" font-family="{body_font}" font-size="14" letter-spacing="1.4" fill="{text}">{date_label}</text>
      <rect x="85" y="425" width="310" height="86" rx="10" fill="{secondary}" stroke="{accent}" stroke-width="1" opacity="0.88"/>
      <text x="240" y="458" text-anchor="middle" font-family="{heading_font}" font-size="21" fill="{primary}">{name}</text>
      <text x="240" y="486" text-anchor="middle" font-family="{body_font}" font-size="11.5" fill="{text}" opacity="0.78">Interactive Map · RSVP · Gallery · Wishes</text>
      <rect x="165" y="542" width="150" height="34" rx="17" fill="{primary}"/>
      <text x="240" y="564" text-anchor="middle" font-family="{body_font}" font-size="12" font-weight="600" fill="{bg}">OPEN INVITE</text>
    </svg>"""

    desk_border = _border_svg_fragment(border_style, primary, accent, 1200, 760)
    desktop_preview = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 760" width="1200" height="760">
      {bg_pattern}
      <rect width="1200" height="760" fill="url(#grad_{pattern_id})"/>
      <rect width="1200" height="760" fill="url(#{pattern_id})"/>
      {desk_border}
      <g transform="translate(360, 40)">{motif_frag}</g>
      <text x="600" y="96" text-anchor="middle" font-family="{body_font}" font-size="14" letter-spacing="4" fill="{primary}">{region_badge.upper()} · {html.escape(spec['code'])}</text>
      <text x="600" y="315" text-anchor="middle" font-family="{heading_font}" font-size="66" font-weight="600" fill="{primary}">{sample_couple}</text>
      <text x="600" y="366" text-anchor="middle" font-family="{body_font}" font-size="18" letter-spacing="2.2" fill="{text}">{date_label} · {subtitle}</text>
      <rect x="180" y="430" width="260" height="190" rx="12" fill="{secondary}" stroke="{accent}" stroke-width="1.2"/>
      <text x="310" y="485" text-anchor="middle" font-family="{heading_font}" font-size="24" fill="{primary}">Ceremony</text>
      <text x="310" y="520" text-anchor="middle" font-family="{body_font}" font-size="14" fill="{text}">Morning Muhurtham</text>
      <rect x="470" y="430" width="260" height="190" rx="12" fill="{primary}" stroke="{accent}" stroke-width="1.2"/>
      <text x="600" y="485" text-anchor="middle" font-family="{heading_font}" font-size="24" fill="{bg}">{name}</text>
      <text x="600" y="525" text-anchor="middle" font-family="{body_font}" font-size="14" fill="{accent}">Live Countdown &amp; RSVP</text>
      <rect x="760" y="430" width="260" height="190" rx="12" fill="{secondary}" stroke="{accent}" stroke-width="1.2"/>
      <text x="890" y="485" text-anchor="middle" font-family="{heading_font}" font-size="24" fill="{primary}">Reception</text>
      <text x="890" y="520" text-anchor="middle" font-family="{body_font}" font-size="14" fill="{text}">Evening Celebration</text>
    </svg>"""

    mob_border = _border_svg_fragment(border_style, primary, accent, 430, 840)
    mobile_preview = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 430 840" width="430" height="840">
      {bg_pattern}
      <rect width="430" height="840" fill="url(#grad_{pattern_id})"/>
      <rect width="430" height="840" fill="url(#{pattern_id})"/>
      {mob_border}
      <g transform="translate(-25, 40)">{motif_frag}</g>
      <text x="215" y="295" text-anchor="middle" font-family="{heading_font}" font-size="36" fill="{primary}">{sample_couple}</text>
      <text x="215" y="340" text-anchor="middle" font-family="{body_font}" font-size="13" fill="{text}">{date_label}</text>
      <rect x="55" y="390" width="320" height="140" rx="12" fill="{secondary}" stroke="{accent}" stroke-width="1.2"/>
      <text x="215" y="445" text-anchor="middle" font-family="{heading_font}" font-size="22" fill="{primary}">{name}</text>
      <text x="215" y="482" text-anchor="middle" font-family="{body_font}" font-size="12" fill="{text}">Mobile-First Digital Card</text>
      <rect x="55" y="560" width="320" height="120" rx="12" fill="{primary}"/>
      <text x="215" y="615" text-anchor="middle" font-family="{heading_font}" font-size="20" fill="{bg}">RSVP &amp; Directions</text>
      <text x="215" y="645" text-anchor="middle" font-family="{body_font}" font-size="12" fill="{accent}">Tap for Google Maps &amp; Wishes</text>
    </svg>"""

    background_svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400">
      {bg_pattern}
      <rect width="400" height="400" fill="{bg}"/>
      <rect width="400" height="400" fill="url(#{pattern_id})"/>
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
        "background": background_svg.encode("utf-8"),
        "border": border_svg.encode("utf-8"),
        "motif": motif_only_svg.encode("utf-8"),
    }
