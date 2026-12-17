import type { GuideText, RenovationSlug } from "./structure.js";

/** The flat renovation section: one guide per stage, in the order the work is done. */
export const renovationEn: Record<RenovationSlug, GuideText> = {
  "reno-plan": {
    title: "Planning: measurements, layout and budget",
    summary:
      "A good renovation starts on paper. A day spent on the plan saves weeks of redoing work and a noticeable share of the budget.",
    warning:
      "Removing or moving walls, enlarging a bathroom into living rooms and moving gas appliances need approval almost everywhere. Check the rules for your building before you start.",
    tools: [
      "Tape measure or laser distance meter",
      "Paper or a floor-plan app",
      "A spreadsheet for the budget",
      "A phone for \"before\" photos",
    ],
    steps: [
      "Decide what kind of renovation you need: cosmetic (walls, floor, ceiling) or a full one with new wiring, pipes and screed. Time and budget depend on it.",
      "Measure every room: wall lengths, height, window and door openings. Draw a plan with dimensions — you'll work out materials from it.",
      "Place furniture, the kitchen and appliances on the plan. Then mark sockets, switches, lights and water outlets to suit them.",
      "Make a budget by section: rough materials, finishing materials, labour, delivery and waste removal. Add 15–20% for surprises.",
      "Write down the order of work and a schedule: messy work first, finishing last. Allow time for plaster and screed to dry.",
      "If you hire tradespeople, compare 2–3 quotes, sign a contract with stages and prices, and pay as each stage is finished.",
      "Warn your neighbours and the building management, find out the allowed hours for noisy work and arrange waste removal.",
      "Photograph the flat before work starts, and the downstairs neighbours' ceiling if they let you — in case of disputes about leaks and cracks.",
    ],
  },
  "reno-demolition": {
    title: "Stripping the old finishes",
    summary:
      "Remove everything that will be replaced: wallpaper, tiles, flooring, doors and fixtures. The cleaner the base, the flatter the new finish.",
    warning:
      "Before demolition, cut the power to the room and shut off the water. Don't break into walls until you know where the wiring runs, and don't touch load-bearing structures.",
    tools: [
      "Rotary hammer with a chisel bit",
      "Scraper and pry bar",
      "Respirator, goggles and gloves",
      "Heavy-duty rubbish bags",
      "Hidden wiring detector",
    ],
    steps: [
      "Move furniture and belongings out, or gather them in one room and cover them tightly with plastic sheeting.",
      "Switch off the breakers for the rooms you're working in and shut off the water. For light, use a battery work lamp or an extension lead from a live circuit.",
      "Tape plastic over doors to other rooms and over vent grilles, or the dust will spread through the flat and the stairwell.",
      "Take off doors, skirting boards, sockets, lights and old fixtures. Cap any pipes left open.",
      "Remove wallpaper, flaking paint and plaster that sounds hollow when tapped. Sound plaster can stay.",
      "Lift tiles and old flooring. Check the screed: if it crumbles or is very uneven, it will have to be replaced.",
      "Take rubbish out as you go. Construction waste can't go in household bins — book a collection.",
      "Finally, clear the dust and inspect walls and floor: note cracks and level differences to deal with later.",
    ],
  },
  "reno-electrics-rough": {
    title: "Wiring: first fix",
    summary:
      "New cables go in, socket boxes are set and the consumer unit is assembled. It will all disappear under plaster, so mistakes here cost the most.",
    warning:
      "Work in the consumer unit and on the supply into the flat can kill. Without experience, leave this stage to an electrician. Before any work, switch off the breaker and check there's no voltage.",
    tools: [
      "Copper cable: usually 1.5 mm² for lighting and 2.5 mm² for sockets",
      "Wall chaser or rotary hammer",
      "Socket back boxes and junction boxes",
      "Voltage tester and multimeter",
      "Breakers and RCDs for the consumer unit",
    ],
    steps: [
      "Using the furniture plan, mark sockets, switches and lights on the walls. Typical heights: sockets 30 cm above the floor, switches 90 cm.",
      "Split the wiring into circuits: lighting separately, sockets by area, the cooker, washing machine, water heater and air conditioner.",
      "Cut chases only horizontally and vertically, never diagonally, so you can always tell where a cable runs.",
      "Lay the cable in the chases, fix it and leave 15–20 cm spare at each outlet. Use copper cable only.",
      "Set the back boxes in gypsum filler so their edge is flush with the future wall surface.",
      "Assemble the consumer unit: a breaker per circuit, an RCD or RCBOs for sockets and the bathroom. Label every breaker.",
      "Test the circuits with a multimeter and photograph every wall with a tape measure in shot — that's your wiring map for the future.",
    ],
  },
  "reno-plumbing-rough": {
    title: "Water supply and drain pipework",
    summary:
      "New pipes go in before plaster and tiles. Decide right away where the bath or shower, toilet, basin and washing machine will be.",
    warning:
      "The riser has to be shut off first — usually the building management does it on request. Risers belong to the whole building; don't replace them without approval.",
    tools: [
      "Polypropylene or PEX-AL-PEX pipes and fittings",
      "Polypropylene welder or press tool",
      "50 and 110 mm drain pipes",
      "Valves, filter and wall-plate elbows",
      "Spirit level",
    ],
    steps: [
      "Mark the connection points on the walls: taps, toilet, washing machine and dishwasher, towel rail.",
      "Right after the riser, fit shut-off valves, a sediment filter, meters and, if the pressure is high, a pressure reducer.",
      "Run the cold and hot water pipes. The fewer joints end up under tiles, the better.",
      "Lay drains with a fall of 2–3 cm per metre towards the stack, with no back-falls and no sharp 90° turns.",
      "Fix the outlets with wall-plate elbows at the right height: hot on the left, cold on the right.",
      "Pressure-test the system: fill it with water, leave it for a day, then check every joint with a dry tissue.",
      "Photograph the pipes with a tape measure before they're covered with plaster or boxing.",
    ],
  },
  "reno-windows": {
    title: "Replacing windows and sills",
    summary:
      "Windows are replaced before plastering: fitting damages the reveals, and new reveals are easiest to finish together with the walls.",
    tools: ["A survey from the company or a tape measure", "Expanding foam", "Vapour-barrier and breathable tapes", "Spirit level", "Protective film"],
    steps: [
      "Book a survey. Decide straight away how many sashes there will be, which open, whether you need insect screens and how wide the sill should be.",
      "Clear a metre and a half in front of the windows and cover the floor and radiators with plastic.",
      "Once the old windows are out, inspect the opening: crumbly brick or concrete must be repaired before the new window goes in.",
      "Make sure the window is set level, fixed with anchors or straps, and the gap filled with foam without voids.",
      "Check the gap is sealed with vapour-barrier tape inside and breathable tape outside. Otherwise the foam gets wet and the window frosts up.",
      "Open and close every sash: it should move easily, not catch the frame and close tightly.",
      "Peel the film off the frames after the messy work, but don't leave it in the sun for more than a couple of months — it gets hard to remove.",
    ],
  },
  "reno-plaster": {
    title: "Plastering walls to screed rails",
    summary:
      "Plaster levels the walls and covers the new wiring and pipes. Flat walls are the base for tiles, wallpaper and paint.",
    tools: [
      "Gypsum plaster for rooms or cement plaster for the bathroom",
      "Metal plaster beads (screed rails)",
      "A 1.5–2 m straightedge",
      "Mixing drill and bucket",
      "Deep-penetrating primer",
    ],
    steps: [
      "Clean the dust off the walls and prime them. Coat smooth concrete with a grit primer so the plaster holds.",
      "Find the high and low spots with a straightedge or laser level. Set the beads vertically, a little closer together than the straightedge is long.",
      "Fix the beads in dabs of plaster and set each one plumb. Let them set.",
      "Mix the plaster in small batches: gypsum starts to set after 40–50 minutes.",
      "Apply plaster between the beads from the bottom up and pull the straightedge along them. Fill the hollows and pull again.",
      "When the surface turns matte, after 30–40 minutes, float it — that makes the wall smooth.",
      "Take the beads out before the plaster is fully dry and fill the grooves with the same mix.",
      "Let the walls dry: gypsum needs about a week, cement 2–4 weeks. No draughts and no heaters.",
    ],
  },
  "reno-screed": {
    title: "Floor screed",
    summary:
      "Screed levels the floor for tiles, laminate or parquet. It's poured after plastering but before the finishing work.",
    warning:
      "Cement screed takes about 28 days to reach its strength. Laminate or parquet laid earlier will be ruined by the moisture coming out of it.",
    tools: ["Sand-cement mix or self-levelling compound", "Edge insulation strip", "Screed rails and straightedge", "Plastic sheeting", "Laser level"],
    steps: [
      "Clear debris, fill large cracks and prime the base.",
      "Find the highest point of the floor and mark one level from it for the whole flat: the floors of all rooms should be in one plane.",
      "Stick edge strip around the walls: it absorbs the screed's expansion and reduces noise.",
      "For a thick screed, set rails in mortar. For layers up to 3–5 cm, a self-levelling compound will do.",
      "Pour the mix and pull the straightedge along the rails. Work from the far wall towards the door.",
      "For the first week, wet the cement screed or keep it under plastic so it doesn't crack.",
      "Check it with a 2 m straightedge: under laminate the gap should be no more than 2 mm.",
    ],
  },
  "reno-waterproofing": {
    title: "Waterproofing the bathroom and toilet",
    summary:
      "Waterproofing protects the neighbours below from leaks. It goes on the floor and the bottom of the walls before tiling.",
    tools: ["Liquid waterproofing membrane", "Waterproofing tape for corners", "Pipe collars", "Brush or roller", "Primer"],
    steps: [
      "Clean and prime the bathroom floor and walls. The base must be dry and sound.",
      "Bed waterproofing tape into every corner, along the floor-to-wall joints and around the floor drain.",
      "Fit special collars over the pipe outlets and bed them into the first coat of membrane.",
      "Apply the first coat on the floor and 20–30 cm up the walls. In the shower area, as high as the splashes reach — about 2 metres.",
      "Once the first coat is dry, apply a second one, brushing across the first so nothing is missed.",
      "Test it: flood the floor with 1–2 cm of water, leave it for a day and make sure the level hasn't dropped and the neighbours below are dry.",
    ],
  },
  "reno-ceiling": {
    title: "Ceiling: skimming or a stretch ceiling",
    summary:
      "The ceiling is finished before the walls so it doesn't spoil fresh wallpaper or paint. A stretch ceiling, on the other hand, goes up at the very end.",
    tools: ["Filler and a wide knife", "Primer", "Joint mesh tape", "Roller with an extension pole", "Sturdy stepladder or platform"],
    steps: [
      "Choose an option: paint over skimmed filler, plasterboard if pipes and wires need hiding, or a stretch ceiling.",
      "For a stretch ceiling, just bring the wires out to the light positions now and mark them. The ceiling itself goes up after wallpaper and paint.",
      "For paint, open up the joints between the floor slabs, fill them and tape them with mesh.",
      "Prime the ceiling and apply 1–2 coats of filler, levelling it with a wide knife.",
      "Once dry, sand with mesh and remove the dust. Check flatness with a lamp shining along the ceiling.",
      "Prime and paint two coats: make the last pass of the roller towards the window, in the direction of the light.",
    ],
  },
  "reno-tile": {
    title: "Tiling",
    summary:
      "Tiles go in the bathroom, toilet and kitchen splashback. Start with a layout so the cut tiles end up in corners nobody looks at.",
    tools: ["Tile adhesive", "Notched trowel", "Tile cutter and angle grinder", "Spacers or a levelling system", "Spirit level", "Grout"],
    steps: [
      "Plan the layout: decide where the rows start so whole tiles are on show and cut ones sit by the door and in corners.",
      "On the walls, fix a straight batten under the second row. The first row is laid last, once the floor is done.",
      "Spread adhesive with a notched trowel on the wall, and for large tiles on the tile as well. Press each tile in with a slight twist.",
      "Keep joints even with spacers and check the level every 2–3 tiles.",
      "Clean adhesive out of the joints straight away, before it sets.",
      "After a day, grout the joints with a rubber float working diagonally, then wipe the tiles with a damp sponge.",
      "Fill corners and the joint with the bath with silicone sealant, not grout: they need a flexible joint.",
    ],
  },
  "reno-putty": {
    title: "Skimming walls for decorating",
    summary:
      "Skimming makes the walls smooth. One coat is enough under wallpaper; paint needs two and careful sanding.",
    tools: ["Base and finishing filler", "Wide and narrow knives", "Sanding mesh, P120–P240", "Primer", "A lamp for checking"],
    steps: [
      "Prime the plastered walls and let them dry.",
      "Fit perforated corner beads on outside corners — they protect the edge from chips.",
      "Apply a thin coat of base filler, evening out small defects.",
      "Once dry, sand the surface and prime again.",
      "Apply finishing filler 1–2 mm thick. Under paint, two thin coats.",
      "Sand with fine mesh while lighting the wall from the side with a lamp: that shows every bump and dip.",
      "Remove the dust and prime the walls before painting or wallpapering.",
    ],
  },
  "reno-walls-finish": {
    title: "Painting walls or hanging wallpaper",
    summary:
      "The final finish for the walls. Wallpaper forgives small unevenness, paint doesn't — but paint is easier to refresh.",
    tools: ["Paint, or wallpaper and paste", "Roller, brush and tray", "Masking tape", "Plumb line or laser level", "A knife with spare blades"],
    steps: [
      "Cover the floor, windows and reveals with plastic and masking tape.",
      "If painting: cut in corners and edges with a brush, then roll the whole wall in overlapping strips.",
      "Apply the second coat only once the first is completely dry — the time is on the tin.",
      "If wallpapering: mark a vertical with a plumb line or laser and hang the first drop exactly on it.",
      "Apply paste to the wall or the paper as the roll says, and push the air out from the centre to the edges.",
      "Trim the excess at the floor and ceiling with a sharp knife. Change the blade often so it doesn't tear the paper.",
      "While the wallpaper dries, 1–2 days, keep windows closed and the air conditioner off: draughts make it peel.",
    ],
  },
  "reno-floor": {
    title: "Final flooring: laminate and vinyl",
    summary: "The final floor goes down once the walls are done, so no paint or paste lands on the new surface.",
    tools: ["Laminate or other flooring", "Underlay", "Spacer wedges", "Jigsaw or handsaw", "Hammer and tapping block"],
    steps: [
      "Make sure the screed is dry and flat. Bring the laminate into the flat 1–2 days ahead so it adjusts to the temperature and humidity.",
      "Lay the underlay edge to edge and tape the seams. On cement screed, put down plastic sheeting first.",
      "Start at the window, along the direction of the light. Leave an 8–10 mm gap at the walls and hold it with wedges.",
      "Start each new row with the offcut from the last one: joints in neighbouring rows should be at least 30–40 cm apart.",
      "Join boards at an angle and tap them in through a block, never with the hammer directly.",
      "In doorways, trim the bottom of the frame so the flooring slides under it.",
      "Remove the wedges and cover the gap with skirting fixed to the wall, not the floor.",
    ],
  },
  "reno-doors": {
    title: "Fitting interior doors",
    summary: "Doors go in after the final floor: that way the bottom gap is set correctly and the door leaf isn't damaged.",
    tools: ["Door set with hardware", "Expanding foam", "Wedges and braces", "Spirit level", "Cordless drill"],
    steps: [
      "Measure the opening: the frame should fit with a 1.5–2 cm gap on each side.",
      "Assemble the frame on a flat floor, check the diagonals and cut in the hinges if they aren't fitted.",
      "Put the frame in the opening, set it level and plumb with wedges and fix it to the wall.",
      "Hang the door and check the gaps: 3–4 mm at the sides and top, about 8–10 mm at the bottom.",
      "Brace the frame so it doesn't bow, and fill the gaps with low-expansion foam.",
      "When the foam has cured, trim the excess and fit extension boards, architraves and handles.",
    ],
  },
  "reno-electrics-finish": {
    title: "Second fix electrics: sockets, switches and lights",
    summary:
      "After the walls are finished, sockets, switches and lights go in. If the first fix was done right, this stage is quick.",
    warning:
      "Before fitting each socket or light, switch off that circuit's breaker and check with a tester that there's no voltage.",
    tools: ["Sockets, switches and frames", "Light fittings", "Voltage tester screwdriver", "Wire connectors", "Screwdrivers"],
    steps: [
      "Switch off the breakers for the circuits you're working on and check with a tester that there's no voltage.",
      "Connect the sockets: live and neutral to the working terminals, the green-and-yellow wire to the earth terminal.",
      "Fit switches so they break the live wire, not the neutral.",
      "Hang lights and chandeliers on fixings rated for their weight.",
      "Switch the breakers back on and check every socket and switch. Press the Test button on the RCD — it should trip.",
      "Check that the labels in the consumer unit match the rooms and appliances.",
    ],
  },
  "reno-plumbing-finish": {
    title: "Second fix plumbing: fitting the fixtures",
    summary: "After tiling, the toilet, basin, taps, bath or shower go in and appliances are connected.",
    tools: ["Sanitaryware and taps", "Flexible connectors", "Sanitary silicone", "PTFE tape or hemp with paste", "Adjustable spanner"],
    steps: [
      "Shut off the water and check that all fixtures and their parts are there.",
      "Set the bath or shower tray level and connect the waste, checking the fall.",
      "Fit the toilet: connect it to the drain, fix it to the floor and connect the water supply.",
      "Hang the basin and fit the trap and tap.",
      "Connect the washing machine and dishwasher to their outlets and valves.",
      "Turn the water on and check every joint with a dry tissue. Check again a day later.",
      "Seal the joints between fixtures and tiles with sanitary silicone.",
    ],
  },
  "reno-final": {
    title: "The finish: furniture, cleaning and sign-off",
    summary: "The last stage: fit the kitchen and furniture, clean the flat after the works and check everything works.",
    tools: ["Vacuum with a fine-dust filter", "Post-renovation cleaning products", "Glass scraper", "A snag list"],
    steps: [
      "If you chose a stretch ceiling, fit it now, before the furniture.",
      "Assemble and fit the kitchen; connect the hob and oven to their dedicated circuits.",
      "Do a deep clean: vacuum first, from top to bottom, then wet-clean in 2–3 passes.",
      "Peel the protective film off windows and doors and clean off paint and paste splashes.",
      "Walk round the flat with a list: test every socket, tap, door and window.",
      "If tradespeople did the work, sign the completion certificate only once every snag is fixed.",
      "Keep photos of hidden pipes and wiring, receipts and the manuals for materials and appliances.",
    ],
  },
};
