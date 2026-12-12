"""Structured prompt assembly and interior architecture catalog metadata."""

from __future__ import annotations

from typing import Any

ROOM_TYPES: dict[str, dict[str, str]] = {
    "Living Room": {
        "description": "Balanced seating focal area, coffee table, media or fireplace wall, layered textiles, and architectural circulation.",
        "tag": "Social & Lounge",
    },
    "Bedroom": {
        "description": "Restful sleeping sanctuary with upholstered headboard, bedside pendants or sconces, layered bedding, and soft drapery.",
        "tag": "Private Suite",
    },
    "Master Bedroom": {
        "description": "Expansive primary suite with statement king bed, lounge seating corner, bespoke millwork wardrobe, and warm layered lighting.",
        "tag": "Primary Suite",
    },
    "Kitchen": {
        "description": "Architectural kitchen with precision cabinetry, stone island waterfall counter, integrated appliances, and sculptural pendants.",
        "tag": "Culinary Space",
    },
    "Dining Room": {
        "description": "Refined dining room anchored by a statement dining table, upholstered chairs, architectural chandelier, and credenza.",
        "tag": "Entertaining",
    },
    "Bathroom": {
        "description": "Spa-grade bathroom featuring monolithic stone vanity, frameless glass enclosure, brushed metallic fixtures, and warm cove lighting.",
        "tag": "Spa & Wellness",
    },
    "Home Office": {
        "description": "Focused executive study with custom desk joinery, built-in shelving, ergonomic seating, and glare-controlled task lighting.",
        "tag": "Workspace",
    },
    "Kids Room": {
        "description": "Playful yet refined children's room with safe rounded joinery, cozy reading nook, practical storage, and soft daylight.",
        "tag": "Youth Suite",
    },
    "Studio Apartment": {
        "description": "Cohesive open-plan studio integrating living, sleeping, and dining zones through subtle architectural dividers and unified materials.",
        "tag": "Compact Living",
    },
    "Full Home Interior": {
        "description": "Seamless open-concept residential interior connecting living, dining, and kitchen volumes with continuous architectural materiality.",
        "tag": "Open Plan",
    },
}

INTERIOR_STYLES: dict[str, dict[str, str]] = {
    "Modern Minimalist": {
        "subtitle": "Clean planes, quiet luxury & sculptural restraint",
        "image": "/media/styles/modern-minimalist.png",
        "prompt": (
            "modern minimalist interior architecture, crisp architectural lines, seamless plastered walls, "
            "low-profile tailored seating, hidden storage millwork, uncluttered negative space, and subtle tactile stone"
        ),
    },
    "Luxury Contemporary": {
        "subtitle": "Curated bespoke furniture, rich stone & warm gallery glow",
        "image": "/media/styles/luxury-contemporary.png",
        "prompt": (
            "luxury contemporary residential interior, bespoke designer furniture, fluted timber wall paneling, "
            "book-matched marble accents, warm bronze detailing, sculptural lighting fixtures, and museum-grade finishes"
        ),
    },
    "Scandinavian": {
        "subtitle": "Light ash wood, airy daylight & tactile cozy textiles",
        "image": "/media/styles/scandinavian.png",
        "prompt": (
            "Scandinavian Nordic interior design, pale white-oak flooring, soft bouclé and linen upholstery, "
            "crafted light timber furniture, abundant airy daylight, ceramic vessels, and serene hygge warmth"
        ),
    },
    "Industrial": {
        "subtitle": "Raw concrete, blackened steel & warm heritage timber",
        "image": "/media/styles/industrial.png",
        "prompt": (
            "refined architectural industrial loft interior, exposed board-formed concrete and warm brick textures, "
            "blackened steel crittall glazing, distressed saddle-leather seating, reclaimed oak, and warm Edison accents"
        ),
    },
    "Traditional Indian": {
        "subtitle": "Carved teakwood, brass accents & heritage craft warmth",
        "image": "/media/styles/traditional-indian.png",
        "prompt": (
            "traditional Indian heritage luxury interior, intricately carved Burmese teakwood arches and jaali screens, "
            "handwoven silk and block-printed textiles, polished Kota or marble flooring, warm antique brass urli and lanterns"
        ),
    },
    "Modern Indian": {
        "subtitle": "Contemporary Indian living with cane, teak & brass warmth",
        "image": "/media/styles/modern-indian.png",
        "prompt": (
            "modern Indian architectural interior, warm teakwood and woven rattan cane furniture, hand-tufted wool rug, "
            "terrazzo or Indian marble flooring, curated brass accents, indoor tropical greenery, and contemporary art"
        ),
    },
    "Japandi": {
        "subtitle": "Japanese wabi-sabi serenity meets Nordic warmth",
        "image": "/media/styles/japandi.png",
        "prompt": (
            "Japandi wabi-sabi interior design, low-slung organic timber furniture, limewash plaster walls, "
            "shoji-inspired slatted oak screens, handmade stoneware ceramics, linen drapery, and tranquil spatial balance"
        ),
    },
    "Bohemian": {
        "subtitle": "Layered artisanal weaves, terracotta & sunlit plants",
        "image": "/media/styles/bohemian.png",
        "prompt": (
            "elevated architectural bohemian interior, layered Moroccan kilim rugs, rattan and warm walnut furnishings, "
            "terracotta planters with lush indoor plants, textured macramé and linen cushions, and warm sunlit tones"
        ),
    },
    "Mediterranean": {
        "subtitle": "Arched limewash walls, travertine & coastal sunlight",
        "image": "/media/styles/mediterranean.png",
        "prompt": (
            "sun-drenched Mediterranean villa interior, sculpted arched plaster openings, honed travertine stone floors, "
            "whitewashed lime plaster walls, aged olive-wood beams, linen slipcovered seating, and wrought-iron details"
        ),
    },
    "Classic European": {
        "subtitle": "Herringbone parquet, wall moldings & timeless elegance",
        "image": "/media/styles/classic-european.png",
        "prompt": (
            "classic Parisian European apartment interior, crisp wainscoting wall moldings, French herringbone oak parquet, "
            "carved marble fireplace mantel, tall casement windows, velvet upholstery, and antique gilt accents"
        ),
    },
    "Art Deco": {
        "subtitle": "Geometric inlays, fluted velvet & champagne brass glamour",
        "image": "/media/styles/art-deco.png",
        "prompt": (
            "sophisticated Art Deco interior architecture, geometric marble floor inlays, channel-tufted jewel-tone or champagne velvet, "
            "fluted walnut paneling, brushed champagne brass trim, and tiered frosted-glass chandeliers"
        ),
    },
    "Contemporary Luxury": {
        "subtitle": "Double-height drama, onyx stone & bespoke architectural glow",
        "image": "/media/styles/contemporary-luxury.png",
        "prompt": (
            "ultra-high-end contemporary luxury penthouse interior, expansive floor-to-ceiling glazing, backlit onyx or marble feature wall, "
            "Italian designer modular sofa, recessed architectural cove lighting, and bespoke curated art"
        ),
    },
}

COLOR_PALETTES: dict[str, str] = {
    "Warm Beige": "warm ivory, sand, champagne taupe, oat linen, and soft caramel undertones",
    "White and Grey": "crisp alabaster white, warm dove grey, architectural slate, and soft charcoal contrast",
    "Earthy Tones": "terracotta clay, olive sage, raw umber, warm ochre, and natural sandstone",
    "Black and Gold": "deep matte obsidian charcoal, smoked bronze, and brushed champagne gold accents",
    "Pastel Colors": "soft blush mist, muted sage green, powder stone blue, and creamy plaster neutrals",
    "Natural Wood": "honeyed white oak, rich American walnut, warm ash timber, and organic cream textiles",
    "Custom Colors": "harmonious bespoke architectural color palette guided by the user instructions",
}

MATERIAL_DESCRIPTIONS: dict[str, str] = {
    "Marble": "honed Calacatta or Carrara marble surfaces with subtle natural veining",
    "Natural Wood": "quarter-sawn natural timber flooring, fluted wood wall paneling, and solid wood joinery",
    "Concrete": "refined microcement and smooth architectural board-formed concrete surfaces",
    "Glass": "low-iron architectural glass partitions, framed mirrors, and crystal-clear glazing",
    "Velvet": "plush matte performance velvet upholstery with realistic soft fabric sheen",
    "Brass": "hand-brushed satin brass and champagne bronze hardware, trims, and lighting fixtures",
    "Natural Stone": "honed travertine, limestone, and textured architectural natural stone cladding",
}

LIGHTING_MODIFIERS: dict[str, str] = {
    "Natural Daylight": "abundant diffused natural daylight streaming through windows with crisp soft-edged shadows and true-to-life material colors",
    "Warm Ambient Lighting": "warm 2700K architectural cove LED lighting, soft wall washers, and inviting table lamps creating layered warmth",
    "Golden Hour": "late-afternoon golden hour sunlight casting long diagonal warm sunbeams across the floor and glowing surface highlights",
    "Soft Evening Lighting": "serene blue-hour twilight outside with warm glowing interior pendants, sconces, and cozy intimate ambiance",
    "Luxury Lighting": "editorial architectural lighting design with dramatic recessed grazers, sculptural statement chandelier glow, and balanced high-contrast highlights",
}

CAMERA_MODIFIERS: dict[str, str] = {
    "Preserve Original Perspective": "strictly preserve the exact camera angle, vanishing point, horizon line, wall geometry, and object placement of the uploaded reference sketch",
    "Eye-Level View": "natural human eye-level interior photography perspective (24mm tilt-shift architectural lens, vertical lines perfectly straight)",
    "Wide-Angle Interior View": "expansive wide-angle interior architectural perspective capturing full room spatial volume while respecting the sketch layout",
    "Architectural Perspective": "polished two-point architectural visualization perspective with razor-sharp vertical lines and balanced spatial depth",
}


def build_interior_prompt(
    *,
    analysis: str = "",
    room_type: str = "Living Room",
    style: str = "Luxury Contemporary",
    color_palette: str = "Warm Beige",
    custom_colors: str = "",
    materials: list[str] | None = None,
    lighting: str = "Natural Daylight",
    camera_view: str = "Preserve Original Perspective",
    custom_prompt: str = "",
) -> str:
    """Assemble a detailed architectural interior visualization prompt."""
    room_info = ROOM_TYPES.get(room_type, ROOM_TYPES["Living Room"])
    style_info = INTERIOR_STYLES.get(style, INTERIOR_STYLES["Luxury Contemporary"])
    palette_desc = COLOR_PALETTES.get(color_palette, COLOR_PALETTES["Warm Beige"])
    lighting_desc = LIGHTING_MODIFIERS.get(lighting, LIGHTING_MODIFIERS["Natural Daylight"])
    camera_desc = CAMERA_MODIFIERS.get(camera_view, CAMERA_MODIFIERS["Preserve Original Perspective"])

    chosen_materials = [m for m in (materials or []) if m in MATERIAL_DESCRIPTIONS]
    if chosen_materials:
        mat_desc = "; ".join(MATERIAL_DESCRIPTIONS[m] for m in chosen_materials)
    else:
        mat_desc = "natural oak wood, honed natural stone, woven linen, and subtle brushed metal hardware"

    if color_palette == "Custom Colors" and custom_colors.strip():
        palette_line = f"{custom_colors.strip()} (harmonized with refined architectural neutrals)"
    elif custom_colors.strip():
        palette_line = f"{palette_desc}; custom accent hues: {custom_colors.strip()}"
    else:
        palette_line = palette_desc

    sections: list[str] = [
        (
            f"Create an ultra-photorealistic, editorial-grade architectural interior photograph of a {room_type} "
            f"(Architectural Digest / V-Ray / Corona Renderer quality)."
        ),
        f"\nROOM FUNCTION & SPATIAL PROGRAM:\n{room_type} — {room_info['description']}",
        f"\nINTERIOR DESIGN STYLE:\n{style} — {style_info['prompt']}",
        f"\nCOLOR PALETTE:\n{palette_line}",
        f"\nKEY MATERIALS & FINISHES:\n{mat_desc}",
        f"\nLIGHTING & ATMOSPHERE:\n{lighting_desc}",
        f"\nCAMERA & PERSPECTIVE:\n{camera_desc}",
    ]

    if analysis and analysis.strip():
        sections.append(f"\nDETECTED SKETCH STRUCTURE & LAYOUT TO PRESERVE:\n{analysis.strip()[:1400]}")

    if custom_prompt and custom_prompt.strip():
        sections.append(f"\nCLIENT CUSTOM REQUIREMENTS:\n{custom_prompt.strip()}")

    sections.append(
        "\nSTRICT STRUCTURAL & QUALITY CONSTRAINTS:\n"
        "- Faithfully preserve the uploaded sketch's wall positions, ceiling planes, doors, windows, room proportions, and major furniture placement.\n"
        "- Transform all hand-drawn pencil strokes into physically plausible architectural surfaces, bespoke joinery, realistic fabrics, and natural light bounce.\n"
        "- Render crisp realistic shadows, natural wood grain, stone veining, soft textile folds, and accurate reflections.\n"
        "- Absolutely no cartoon, CGI-plastic, distorted geometry, floating objects, or hand-drawn sketch lines remaining in the final photograph."
    )

    return "\n".join(sections)


def get_renderer_catalog() -> dict[str, Any]:
    """Return structured configuration options for the AI Interior Renderer UI."""
    return {
        "room_types": [
            {"name": name, "description": meta["description"], "tag": meta["tag"]}
            for name, meta in ROOM_TYPES.items()
        ],
        "styles": [
            {
                "name": name,
                "subtitle": meta["subtitle"],
                "image": meta["image"],
            }
            for name, meta in INTERIOR_STYLES.items()
        ],
        "color_palettes": list(COLOR_PALETTES.keys()),
        "materials": list(MATERIAL_DESCRIPTIONS.keys()),
        "lighting_options": list(LIGHTING_MODIFIERS.keys()),
        "camera_views": list(CAMERA_MODIFIERS.keys()),
        "resolutions": [
            {"id": "1024x1024", "label": "1024 × 1024 (Studio Standard)", "width": 1024, "height": 1024, "hd": False},
            {"id": "1536x1536", "label": "1536 × 1536 (Architectural HD)", "width": 1536, "height": 1536, "hd": True},
            {"id": "2048x2048", "label": "2048 × 2048 (Ultra HD Print)", "width": 2048, "height": 2048, "hd": True},
        ],
    }
