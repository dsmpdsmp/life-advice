import type { MaterialTexts } from "./types";

export const en: MaterialTexts = {
  paint: {
    title: "Wall and ceiling paint",
    question: "Which paint for what: acrylic, latex, silicone, enamel",
    intro:
      "Homes almost always use water-based paint: it has no smell, dries fast and washes off tools with water. The kinds differ in how well the wall copes with washing and damp afterwards.",
    kinds: [
      {
        name: "Acrylic",
        use: "Walls in rooms, hallways and kitchens. The all-round choice: scrub-resistant, goes on filler, plasterboard and paintable wallpaper.",
        note: "The cheapest “interior” paints with no washability class are too weak for a kitchen or hallway.",
      },
      {
        name: "Latex",
        use: "Walls that get washed a lot: hallway, nursery, kitchen. A dense, flexible film that survives many wet cleanings.",
        note: "Costs more than acrylic. A satin sheen shows up every bump, so the wall must be smooth.",
      },
      {
        name: "Silicone (silicone-acrylic)",
        use: "Bathroom, toilet, kitchen by the hob: sheds water and dirt yet lets vapour through. Often has an anti-mould additive.",
      },
      {
        name: "Deep-matt ceiling paint",
        use: "Ceilings: no glare, hides small bumps. Some go on pink and dry white, so you can see missed spots.",
        note: "Impractical on walls: it barely washes.",
      },
      {
        name: "Alkyd enamel",
        use: "Metal, wood, pipes, doors: a hard glossy film. For radiators use heat-resistant enamel only.",
        note: "Strong smell, yellows with time. Not used on living-room walls.",
      },
      {
        name: "Cheap PVA emulsion",
        use: "Storerooms, temporary touch-ups.",
        note: "Marks easily and rubs off with a damp cloth.",
      },
    ],
    tips: [
      "Wet scrub resistance class (EN 13300): 1–2 can be scrubbed, for kitchens, hallways and nurseries; 3 for bedrooms and living rooms; 4–5 for ceilings only.",
      "Sheen: deep matt and matt hide bumps; satin and eggshell wash more easily but need a perfectly flat wall.",
      "The coverage on the tin is for one coat on a smooth primed wall. Walls get two coats; add 10% extra.",
      "Have all the paint tinted at once: a tin mixed later can come out a slightly different shade.",
      "Base A (white) is for light and pastel colours, base C (clear) for deep ones.",
    ],
    keywords: "paint painting emulsion enamel colour tint walls ceiling",
  },

  primer: {
    title: "Primer",
    question: "Which primer: deep-penetrating, bonding primer, primer for paint",
    intro:
      "Primer evens out how much the surface soaks up and binds dust. Without it paint goes on patchy, and plaster, adhesive and screed hold worse.",
    kinds: [
      {
        name: "Deep-penetrating",
        use: "Porous, dusty surfaces: brick, aerated concrete, old plaster, screed. Before plastering, tiling or self-levelling.",
        note: "Not enough on smooth cast concrete: gypsum plaster may slide off.",
      },
      {
        name: "Bonding primer (with sand)",
        use: "Smooth surfaces that don't absorb: cast concrete, old oil paint, tiles you'll tile over. The rough sandy layer gives grip.",
      },
      {
        name: "Primer for paint and wallpaper",
        use: "Filler and plasterboard before painting or papering: less paint and paste needed, even colour. Often white.",
      },
      {
        name: "Anti-mould primer",
        use: "Bathrooms, toilets, cold corners and anywhere mould has appeared: stops it under the finish.",
      },
    ],
    tips: [
      "Remove dust and anything flaking first: primer won't glue down what's already loose.",
      "Apply with a roller or brush; on very thirsty surfaces use two coats, the second once the first is dry (usually 1–4 hours, see the tin).",
      "A glossy film after drying means too much primer: paint may peel off it.",
      "Dilute concentrate exactly as the label says: thicker is not better.",
    ],
    keywords: "primer priming undercoat sealer bonding",
  },

  plaster: {
    title: "Plaster",
    question: "Gypsum or cement plaster: which for a room and which for a bathroom",
    intro:
      "Plaster levels walls in a layer from 5 mm to several centimetres. The main choice is gypsum or cement, and it depends on how damp the room is.",
    kinds: [
      {
        name: "Gypsum",
        use: "Rooms, hallway, kitchen. Easy to level in one go at 5–50 mm, doesn't crack, dries in about a week.",
        note: "Not for places that get wet directly, unheated rooms or outside walls.",
      },
      {
        name: "Sand and cement",
        use: "Bathrooms under tiles, balconies, basements, outside walls: unafraid of damp and frost.",
        note: "Dries slowly, shrinks and cracks, harder to work. It's skimmed before painting.",
      },
      {
        name: "Cement and lime",
        use: "Damp rooms and brick walls: more workable than cement and cracks less.",
      },
      {
        name: "Decorative (textured, Venetian)",
        use: "A finish coat instead of paint or wallpaper.",
        note: "Doesn't level the wall: the surface must already be flat.",
      },
    ],
    tips: [
      "If a wall is more than 5 cm out of true, lining it with plasterboard is cheaper than a thick layer.",
      "Consumption: gypsum about 0.9 kg per m² per millimetre, cement about 1.7 kg.",
      "Mixed gypsum plaster lasts 45–60 minutes: mix only what you can put on.",
      "Tiles can go on gypsum plaster in dry rooms; in the shower area, on cement plaster with waterproofing.",
    ],
    keywords: "plaster plastering render levelling walls",
  },

  putty: {
    title: "Filler (skim coat)",
    question: "Base or finishing, gypsum or ready-mixed: which filler you need",
    intro: "Filler is a thin layer over plaster or plasterboard. It removes small bumps and gives a smooth wall for paint or wallpaper.",
    kinds: [
      {
        name: "Base filler",
        use: "First 2–10 mm coat over plaster, filling holes and joints. Strong and slightly gritty.",
        note: "Not a final coat under paint: the grit shows.",
      },
      {
        name: "Finishing filler",
        use: "Last 0.5–2 mm coat under paint and thin wallpaper: fine, white, sands easily.",
      },
      {
        name: "All-purpose",
        use: "Small jobs with minor bumps: one mix both levels and finishes.",
      },
      {
        name: "Ready-mixed (in a tub)",
        use: "A finish under paint: very smooth, no mixing, stays usable in the tub for long. Easy for beginners.",
        note: "Costs more than powder; can't go on thick.",
      },
      {
        name: "Cement-based",
        use: "Bathroom, kitchen by the sink, balcony: copes with damp.",
        note: "Hard to sand and may shrink.",
      },
      {
        name: "Plasterboard joint filler",
        use: "Board joints with reinforcing tape and screw heads: strong, doesn't crack at the seams.",
      },
    ],
    tips: [
      "Under paint: two coats of finishing filler. Under heavy wallpaper, base plus one finish coat is enough.",
      "Gypsum filler is for dry rooms, cement for damp ones; it's in large print on the bag.",
      "Prime before each coat. Sand the finish with P180–P240 mesh or paper.",
      "Check the wall with a lamp held to the side: raking light shows every ripple.",
    ],
    keywords: "filler skim coat spackle putty finishing",
  },

  wallpaper: {
    title: "Wallpaper and paste",
    question: "Paper, non-woven, vinyl, glass fibre: which wallpaper where",
    intro:
      "Wallpapers differ in their backing (paper or non-woven) and their top layer. That decides whether they wash, hide flaws and how easy they are to hang.",
    kinds: [
      {
        name: "Paper",
        use: "Bedroom, nursery, budget jobs: breathable and cheap.",
        note: "Doesn't wash; gets wet and stretches with paste, so it's harder to hang.",
      },
      {
        name: "Non-woven",
        use: "Almost any room: doesn't stretch, paste goes on the wall only, hides hairline cracks. Paintable kinds can be repainted several times.",
      },
      {
        name: "Vinyl on non-woven",
        use: "Hallway, entrance, kitchen: tough and washable. Dense and hot-embossed vinyl are the most durable.",
        note: "Barely lets vapour through: in a damp room prime the wall with anti-mould primer first.",
      },
      {
        name: "Glass fibre",
        use: "Paintable, for hallways and walls with small cracks: reinforces the wall and lasts very long.",
        note: "Wear gloves and long sleeves: the fibres itch.",
      },
      {
        name: "Textile and natural (bamboo, cork)",
        use: "An accent wall in a bedroom or living room.",
        note: "Not washable, absorb smells, tricky to hang.",
      },
    ],
    tips: [
      "Label symbols: one wave — moisture-resistant, several waves or a brush — washable. Arrows show how the pattern matches.",
      "All rolls must have the same batch number: batches differ in shade.",
      "If the pattern repeat is over 30 cm, buy 1–2 extra rolls.",
      "Choose paste by the backing, not the pattern: non-woven paste for non-woven, paper paste for paper, special paste for heavy and glass fibre.",
      "Metre-wide rolls go up faster; half-metre rolls are easier on uneven walls.",
    ],
    keywords: "wallpaper paste non-woven vinyl glass fibre hanging",
  },

  drywall: {
    title: "Plasterboard and studs",
    question: "Which plasterboard: standard, moisture-resistant, fire-resistant",
    intro:
      "Plasterboard (drywall) is gypsum in a paper facing. It levels crooked walls and makes partitions, boxing and ceilings. The kind is shown by the facing colour and marking.",
    kinds: [
      {
        name: "Standard board (grey)",
        use: "Walls and ceilings in dry rooms. 12.5 mm for walls, 9.5 mm for ceilings and curves.",
      },
      {
        name: "Moisture-resistant (green)",
        use: "Bathroom, toilet, kitchen: the core and facing are treated against damp.",
        note: "Moisture-resistant isn't waterproof: shower areas still need waterproofing under tiles.",
      },
      {
        name: "Fire-resistant (pink or red marking)",
        use: "Boxing around flues and fireplaces, recesses for the fuse box.",
      },
      {
        name: "Moisture- and fire-resistant",
        use: "Kitchen by the cooker, boiler room.",
      },
      {
        name: "Metal studs",
        use: "Wall and ceiling lining: CD 60×27 profile with UD 28×27 track. Partitions: CW 50, 75 or 100 studs with UW track of the same size.",
      },
    ],
    tips: [
      "Stud spacing: 60 cm on walls, 40–50 cm on ceilings; under tiles 40 cm or a double layer of board.",
      "Screws every 15–25 cm, heads set 1 mm deep without tearing the paper.",
      "For heavy shelves, cupboards and TVs, fit a backing (timber or plywood) in the frame beforehand.",
      "Let boards lie in the flat for a day to adjust to its humidity.",
    ],
    keywords: "plasterboard drywall gypsum board partition stud",
  },

  screed: {
    title: "Screed and self-levelling floor",
    question: "Sand-cement screed, self-levelling compound or dry screed: which to choose",
    intro:
      "Screed levels the floor for tiles, laminate or parquet. Choose the mix by layer thickness: the thinner the layer, the runnier and dearer the mix.",
    kinds: [
      {
        name: "Sand and cement",
        use: "Layers of 3–10 cm, big level differences, underfloor heating pipes. Cheap and strong.",
        note: "Laminate and parquet can go down after about four weeks of drying. Under 3 cm it cracks.",
      },
      {
        name: "Semi-dry machine-laid",
        use: "Large areas: less water, so it dries faster and cracks less. Laid by crews with a pump.",
      },
      {
        name: "Self-levelling compound (finishing)",
        use: "A thin 2–10 mm layer over screed under laminate, lino and vinyl: a perfectly flat surface.",
        note: "Won't fix big differences cheaply. Without primer underneath it bubbles.",
      },
      {
        name: "Self-levelling compound (base, fast-setting)",
        use: "Layers of 10–80 mm when time matters: walkable in a few hours.",
      },
      {
        name: "Dry screed (expanded clay and gypsum fibre boards)",
        use: "Timber floors and old buildings that can't take weight or water. Ready at once.",
        note: "Afraid of leaks: not for bathrooms.",
      },
    ],
    tips: [
      "Stick edge insulation strip around the room: without it the screed cracks as it expands.",
      "Above underfloor heating pipes you need at least 3 cm of screed.",
      "Keep cement screed damp and covered with film for the first days so it doesn't dry out too fast.",
      "Readiness test: tape down 1×1 m of film for a day. If it's damp underneath, it's too early for the floor covering.",
    ],
    keywords: "screed self-levelling compound floor levelling",
  },

  flooring: {
    title: "Floor coverings",
    question: "Laminate, vinyl, lino or parquet: what to lay in which room",
    intro: "Choose by room: kitchens and entrances need resistance to water and wear, bedrooms warmth and quiet.",
    kinds: [
      {
        name: "Laminate",
        use: "Rooms and hallways. Class 31 for bedrooms, 32 for living rooms and nurseries, 33 for hallways and kitchens. 8–12 mm thick.",
        note: "Ordinary laminate swells with water. By the front door and in the kitchen use water-resistant only; tiles are better in bathrooms.",
      },
      {
        name: "Rigid vinyl (SPC) and vinyl tiles",
        use: "Kitchens, entrances, rooms, even bathrooms: waterproof, thin, quiet and warm underfoot.",
        note: "Glue-down vinyl needs a perfectly flat self-levelled floor.",
      },
      {
        name: "Linoleum",
        use: "Kitchens, nurseries, budget jobs: waterproof and soft. Domestic grade for rooms, heavier grade for kitchens and hallways.",
      },
      {
        name: "Engineered board and solid wood",
        use: "Living room, bedroom: real wood that can be sanded and refinished.",
        note: "Dislikes water and dry winter air, scratches.",
      },
      {
        name: "Underlay",
        use: "Laminate: fibreboard or XPS, 2–5 mm. Rigid vinyl: thin 1–1.5 mm or pre-attached. Underfloor heating: a special low-resistance underlay.",
      },
      {
        name: "Skirting",
        use: "Covers the gap at the wall. PVC is cheap, waterproof and has a cable channel inside. MDF and wood match doors and floors.",
        note: "Fix skirting to the wall, not the floor: a floating floor needs room to move.",
      },
    ],
    tips: [
      "Leave the packs in the room for 48 hours before laying.",
      "Floor flatness under laminate: within 2 mm over 2 m; vinyl needs even flatter.",
      "Not every covering suits underfloor heating: look for the symbol on the pack.",
      "Cutting waste: 5–7% laid straight, 10–15% diagonally or in herringbone.",
      "Leave an 8–10 mm gap at the walls; the skirting covers it.",
    ],
    keywords: "laminate vinyl spc lvt linoleum lino parquet engineered underlay skirting flooring",
  },

  tile: {
    title: "Tiles and porcelain stoneware",
    question: "Which tiles for floors, walls and bathrooms",
    intro:
      "Ceramic tiles, porcelain stoneware and clinker differ in strength and how much water they absorb. Floors and wet areas need denser, non-slip tiles.",
    kinds: [
      {
        name: "Ceramic wall tiles",
        use: "Bathroom walls, kitchen splashbacks: light and easier to cut.",
        note: "Not for floors: they crack on impact and are slippery.",
      },
      {
        name: "Porcelain stoneware",
        use: "Floors anywhere: entrance, kitchen, bathroom, balcony, stairs. Very hard, barely absorbs water, frost-proof. Fine on walls too.",
        note: "Harder to cut and needs C2 adhesive.",
      },
      {
        name: "Large format (60×120 and up)",
        use: "Living room, kitchen, bathroom — very few joints.",
        note: "Needs a perfectly flat base, a levelling system and experience.",
      },
      {
        name: "Clinker",
        use: "Balconies, porches, outdoor steps, facades.",
      },
      {
        name: "Mosaic",
        use: "Curved surfaces, shower drains and trays, accents.",
      },
    ],
    tips: [
      "A foot symbol on the box means floor tile, a hand means wall tile.",
      "PEI wear rating for floors: I–II bathrooms and bedrooms, III rooms and kitchens, IV entrances and hallways.",
      "Slip rating: R9–R10 for bathroom and kitchen floors, R11 and above for walk-in showers and outdoors.",
      "Shade and calibre are printed by the code on the box: buy all tiles from one batch.",
      "Extra: 10% laid straight, 15% diagonally and for large format.",
    ],
    keywords: "tile tiles porcelain ceramic mosaic clinker splashback",
  },

  "tile-adhesive": {
    title: "Tile adhesive",
    question: "Which tile adhesive: C1, C2, flexible, white",
    intro: "Match the adhesive to the tile and the base: the bigger and denser the tile and the harder the conditions, the higher the class.",
    kinds: [
      {
        name: "C1 (standard cement-based)",
        use: "Ceramic tiles up to 30×30 on flat concrete or plastered walls and floors.",
      },
      {
        name: "C2 (improved)",
        use: "Porcelain, tiles over 30×30, bathrooms, kitchens, underfloor heating. The default for most jobs.",
      },
      {
        name: "C2 TE S1 (flexible)",
        use: "Large format, underfloor heating, plasterboard, tile over old tile, balconies.",
      },
      {
        name: "White",
        use: "Glass mosaic and light marble: grey adhesive shows through.",
      },
      {
        name: "Ready-mixed dispersion (in a tub)",
        use: "Small tiles on plasterboard and flat walls in dry rooms.",
        note: "Not for floors, showers or heavy tiles.",
      },
    ],
    tips: [
      "Marking (EN 12004): C cement-based, D dispersion; 2 improved bond; T no slip on walls; E longer open time; F fast-setting; S1, S2 flexible.",
      "Consumption depends on the notch: 6 mm about 3 kg/m², 8 mm 4–5 kg/m², 10–12 mm 5–7 kg/m².",
      "Large tiles and porcelain on floors are buttered on both sides — base and tile — so there are no voids.",
      "Mixed adhesive lasts 2–4 hours. Don't thin it with water once it stiffens.",
    ],
    keywords: "tile adhesive glue porcelain",
  },

  grout: {
    title: "Grout",
    question: "Cement or epoxy grout: which won't go dark",
    intro: "Grout fills the joints between tiles. It decides whether joints darken, grow mould and let water through.",
    kinds: [
      {
        name: "Cement grout",
        use: "Walls and floors in rooms, kitchens and bathrooms away from direct water.",
        note: "Absorbs dirt and darkens; in showers it can grow mould. Seal the joints with a water-repellent treatment.",
      },
      {
        name: "Improved cement grout (CG2WA)",
        use: "Bathrooms, kitchens, entrance floors: water-repellent and hard-wearing.",
      },
      {
        name: "Epoxy",
        use: "Showers, splashbacks, worktops, kitchen floors, mosaic: doesn't absorb water or dirt, keeps its colour.",
        note: "Costs more and sets fast: wipe residue off tiles immediately; harder to work.",
      },
      {
        name: "Ready-mixed polyurethane",
        use: "DIY bathrooms: no mixing, flexible, easier to clean up than epoxy.",
      },
    ],
    tips: [
      "Joint width is on the pack: narrow 1–2 mm joints need fine grout.",
      "Inside corners and joints with the bath, tray and basin get sanitary silicone, not grout: they move and grout would crack.",
      "White grout on floors greys quickly: grey or beige is more practical.",
      "Grout usually a day after tiling — the exact time is on the adhesive bag.",
    ],
    keywords: "grout joints epoxy",
  },

  waterproofing: {
    title: "Waterproofing",
    question: "Which waterproofing under tiles in a bathroom and shower",
    intro:
      "Waterproofing is the layer under the tiles. If water seeps through a joint, it won't reach the neighbours below. It's done in bathrooms, showers, toilets and on balconies.",
    kinds: [
      {
        name: "Liquid polymer membrane (in a tub)",
        use: "Bathrooms and toilets: two coats by brush or roller, dries in hours, tiles go straight on top.",
      },
      {
        name: "Flexible cementitious (two-part)",
        use: "Walk-in showers, balconies, terraces: tougher and resists water pressure.",
      },
      {
        name: "Bitumen (liquid or rolls)",
        use: "Basements, foundations, roofs, under screed on the ground floor.",
        note: "Not under tiles indoors: adhesive won't stick to bitumen, and it smells.",
      },
      {
        name: "Tape, corners and pipe collars",
        use: "Corners, wall-floor joints, pipe exits and drains are the weak spots. Seal them before the main coat.",
      },
    ],
    tips: [
      "Cover the whole bathroom floor and 20 cm up the walls; in the shower area, up to the shower head, about 2 m.",
      "Apply on a primed base; the second coat at right angles to the first.",
      "Test a walk-in shower before tiling: flood it with 1–2 cm of water for a day and check nothing leaks.",
      "The tile adhesive must suit the membrane: compatibility is on the tub.",
    ],
    keywords: "waterproofing tanking membrane shower bathroom leak",
  },

  sealant: {
    title: "Sealants and expanding foam",
    question: "Silicone, acrylic or foam: what to fill a gap with",
    intro:
      "Sealant closes joints that move: around baths, basins, windows and skirting. Expanding foam fills large gaps and holds doors and windows.",
    kinds: [
      {
        name: "Sanitary silicone",
        use: "Bath, tray, basin and toilet joints with tiles: watertight with an anti-mould additive.",
        note: "Can't be painted; nothing sticks to it.",
      },
      {
        name: "Acrylic (decorator's caulk)",
        use: "Dry gaps to be painted: between skirting and wall, around reveals, cracks.",
        note: "Washes out and darkens in wet areas.",
      },
      {
        name: "Hybrid (MS polymer)",
        use: "Almost everything: wet areas and painting, sticking mirrors and skirting, works on damp surfaces.",
        note: "Costs more than silicone or acrylic.",
      },
      {
        name: "DIY expanding foam (with straw)",
        use: "Small gaps and pipe holes through walls.",
      },
      {
        name: "Gun-grade foam",
        use: "Fitting doors and windows: precise and economical. Use low-expansion foam for door frames so they don't bow.",
      },
      {
        name: "Foam adhesive",
        use: "Gluing insulation boards, aerated concrete blocks, panels.",
      },
    ],
    tips: [
      "Degrease and dry the joint before silicone. Fill the bath with water first so the seal won't tear when it's in use.",
      "Foam breaks down in sunlight: cover the trimmed foam with sealant, plaster or trim.",
      "In winter use winter-grade foam: the can says down to what temperature it works.",
      "Shake the can for 30 seconds and mist the gap with water: the foam expands better.",
    ],
    keywords: "sealant silicone caulk acrylic expanding foam gap bath",
  },

  cable: {
    title: "Cable and circuit breakers",
    question: "Which cable and breaker for lights, sockets and the cooker",
    intro:
      "Cable size and breaker are chosen together: the breaker protects the cable from overheating. A mistake here is a fire risk, so leave the consumer unit and new circuits to an electrician.",
    kinds: [
      {
        name: "Copper 3×1.5 mm², flame-retardant",
        use: "Lighting. 10 A breaker.",
      },
      {
        name: "Copper 3×2.5 mm², flame-retardant",
        use: "Sockets; the washing machine and dishwasher each on their own circuit. 16 A breaker.",
      },
      {
        name: "Copper 3×6 mm², flame-retardant",
        use: "Electric cooker or hob. 32 A breaker.",
      },
      {
        name: "RCD and RCBO",
        use: "Protect people from electric shock if current leaks. Needed on bathroom, kitchen, washing machine and socket circuits — with a 30 mA trip.",
      },
      {
        name: "Flexible cords",
        use: "Extension leads and connecting appliances.",
        note: "Not for wiring hidden in walls. Aluminium cable isn't used in flats either.",
      },
    ],
    tips: [
      "Use low-smoke, flame-retardant cable (marked “ng-LS” in Russia and Ukraine, LSZH elsewhere).",
      "Copper only. Check the real size: cut-price cable has thinner cores than stated. A 2.5 mm² core is about 1.8 mm across.",
      "Three cores: live, neutral and earth (yellow-green) — even if the old building has no earth yet.",
      "Never fit a bigger breaker “so it stops tripping”: the cable will overheat.",
      "Oven, water heater, air conditioner — each on its own circuit.",
    ],
    keywords: "cable wire wiring breaker rcd rcbo electrics circuit",
  },

  fasteners: {
    title: "Wall plugs and fixings",
    question: "Which wall plug for concrete, brick, aerated concrete and plasterboard",
    intro:
      "Choose fixings by wall and weight. First find out what the wall is: concrete drills hard with grey dust, brick gives red dust, aerated concrete white dust and drills easily, plasterboard is hollow behind.",
    kinds: [
      {
        name: "Plastic expansion plug",
        use: "Concrete and solid brick: shelves, curtain rails, mirrors, pictures. Usually 6×30 to 8×50.",
      },
      {
        name: "Plug for hollow brick",
        use: "Hollow brick and blocks: long, with several expansion zones.",
      },
      {
        name: "Aerated concrete plug",
        use: "Aerated and foam concrete: spiral or with large fins. A normal plug just spins.",
      },
      {
        name: "Butterfly and metal cavity anchor",
        use: "Plasterboard: a plastic butterfly for light items, a metal cavity anchor for shelves and cabinets, up to 20 kg per fixing.",
        note: "Anything heavier goes into a backing board or a frame stud.",
      },
      {
        name: "Anchor bolt",
        use: "Heavy items in concrete and solid brick: wall cabinets, water heaters, TV brackets.",
      },
      {
        name: "Chemical anchor",
        use: "Heavy items in hollow brick and aerated concrete: resin fills the voids and holds firm.",
      },
    ],
    tips: [
      "Plug length: plaster thickness plus 3–5 cm into the wall itself — a plug in plaster alone won't hold.",
      "Use a drill bit the same size as the plug. Drill hollow brick and aerated concrete without hammer.",
      "Screw for a 6 mm plug: 4–4.5 mm; for 8 mm: 5–6 mm. Length: plug plus the thickness of what you hang.",
      "Check for cables with a detector first: they run vertically and horizontally from sockets and switches.",
    ],
    keywords: "wall plug anchor screw fixing hang shelf drill wall",
  },
};
