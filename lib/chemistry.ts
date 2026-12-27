export type ElementCategory = 'alkali' | 'alkaline' | 'transition' | 'post-transition' | 'metalloid' | 'nonmetal' | 'halogen' | 'noble-gas' | 'lanthanide' | 'actinide';

export type Element = {
  number: number;
  symbol: string;
  name: string;
  category: ElementCategory;
  row: number;
  column: number;
  common: boolean;
};

export type ChemistryMode = 'starter' | 'expanded';
export type Condition = 'heat' | 'water' | 'oxygen' | 'electricity';
export type ChemistryKind = 'compound' | 'possible' | 'mixture' | 'multiple' | 'unsupported';

export type ChemistryResult = {
  kind: ChemistryKind;
  title: string;
  formula?: string;
  ratio?: Record<string, number>;
  context?: string;
  equation?: string;
  summary: string;
  why: string;
  uses?: string;
  safety?: string;
  tryNext?: string;
};

type Rule = ChemistryResult & {
  key: string;
  ratio: Record<string, number>;
  starter?: boolean;
  required?: Condition[];
};

const ELEMENT_NAMES: [string, string][] = [
  ['H','Hydrogen'],['He','Helium'],['Li','Lithium'],['Be','Beryllium'],['B','Boron'],['C','Carbon'],['N','Nitrogen'],['O','Oxygen'],['F','Fluorine'],['Ne','Neon'],
  ['Na','Sodium'],['Mg','Magnesium'],['Al','Aluminium'],['Si','Silicon'],['P','Phosphorus'],['S','Sulfur'],['Cl','Chlorine'],['Ar','Argon'],['K','Potassium'],['Ca','Calcium'],
  ['Sc','Scandium'],['Ti','Titanium'],['V','Vanadium'],['Cr','Chromium'],['Mn','Manganese'],['Fe','Iron'],['Co','Cobalt'],['Ni','Nickel'],['Cu','Copper'],['Zn','Zinc'],
  ['Ga','Gallium'],['Ge','Germanium'],['As','Arsenic'],['Se','Selenium'],['Br','Bromine'],['Kr','Krypton'],['Rb','Rubidium'],['Sr','Strontium'],['Y','Yttrium'],['Zr','Zirconium'],
  ['Nb','Niobium'],['Mo','Molybdenum'],['Tc','Technetium'],['Ru','Ruthenium'],['Rh','Rhodium'],['Pd','Palladium'],['Ag','Silver'],['Cd','Cadmium'],['In','Indium'],['Sn','Tin'],
  ['Sb','Antimony'],['Te','Tellurium'],['I','Iodine'],['Xe','Xenon'],['Cs','Caesium'],['Ba','Barium'],['La','Lanthanum'],['Ce','Cerium'],['Pr','Praseodymium'],['Nd','Neodymium'],
  ['Pm','Promethium'],['Sm','Samarium'],['Eu','Europium'],['Gd','Gadolinium'],['Tb','Terbium'],['Dy','Dysprosium'],['Ho','Holmium'],['Er','Erbium'],['Tm','Thulium'],['Yb','Ytterbium'],
  ['Lu','Lutetium'],['Hf','Hafnium'],['Ta','Tantalum'],['W','Tungsten'],['Re','Rhenium'],['Os','Osmium'],['Ir','Iridium'],['Pt','Platinum'],['Au','Gold'],['Hg','Mercury'],
  ['Tl','Thallium'],['Pb','Lead'],['Bi','Bismuth'],['Po','Polonium'],['At','Astatine'],['Rn','Radon'],['Fr','Francium'],['Ra','Radium'],['Ac','Actinium'],['Th','Thorium'],
  ['Pa','Protactinium'],['U','Uranium'],['Np','Neptunium'],['Pu','Plutonium'],['Am','Americium'],['Cm','Curium'],['Bk','Berkelium'],['Cf','Californium'],['Es','Einsteinium'],['Fm','Fermium'],
  ['Md','Mendelevium'],['No','Nobelium'],['Lr','Lawrencium'],['Rf','Rutherfordium'],['Db','Dubnium'],['Sg','Seaborgium'],['Bh','Bohrium'],['Hs','Hassium'],['Mt','Meitnerium'],['Ds','Darmstadtium'],
  ['Rg','Roentgenium'],['Cn','Copernicium'],['Nh','Nihonium'],['Fl','Flerovium'],['Mc','Moscovium'],['Lv','Livermorium'],['Ts','Tennessine'],['Og','Oganesson'],
];

const MAIN_ROWS: string[][] = [
  ['H','','','','','','','','','','','','','','','','','He'],
  ['Li','Be','','','','','','','','','','','B','C','N','O','F','Ne'],
  ['Na','Mg','','','','','','','','','','','Al','Si','P','S','Cl','Ar'],
  ['K','Ca','Sc','Ti','V','Cr','Mn','Fe','Co','Ni','Cu','Zn','Ga','Ge','As','Se','Br','Kr'],
  ['Rb','Sr','Y','Zr','Nb','Mo','Tc','Ru','Rh','Pd','Ag','Cd','In','Sn','Sb','Te','I','Xe'],
  ['Cs','Ba','','Hf','Ta','W','Re','Os','Ir','Pt','Au','Hg','Tl','Pb','Bi','Po','At','Rn'],
  ['Fr','Ra','','Rf','Db','Sg','Bh','Hs','Mt','Ds','Rg','Cn','Nh','Fl','Mc','Lv','Ts','Og'],
];

const COMMON = new Set(['H','Li','B','C','N','O','F','Na','Mg','Al','Si','P','S','Cl','K','Ca','Fe','Cu','Zn','Ag','Br','I']);
const SETS = {
  alkali: new Set(['Li','Na','K','Rb','Cs','Fr']),
  alkaline: new Set(['Be','Mg','Ca','Sr','Ba','Ra']),
  metalloid: new Set(['B','Si','Ge','As','Sb','Te','Po']),
  nonmetal: new Set(['H','C','N','O','P','S','Se']),
  halogen: new Set(['F','Cl','Br','I','At','Ts']),
  noble: new Set(['He','Ne','Ar','Kr','Xe','Rn','Og']),
  post: new Set(['Al','Ga','In','Sn','Tl','Pb','Bi','Nh','Fl','Mc','Lv']),
};

function categoryFor(symbol: string, number: number): ElementCategory {
  if (number >= 57 && number <= 71) return 'lanthanide';
  if (number >= 89 && number <= 103) return 'actinide';
  if (SETS.alkali.has(symbol)) return 'alkali';
  if (SETS.alkaline.has(symbol)) return 'alkaline';
  if (SETS.metalloid.has(symbol)) return 'metalloid';
  if (SETS.nonmetal.has(symbol)) return 'nonmetal';
  if (SETS.halogen.has(symbol)) return 'halogen';
  if (SETS.noble.has(symbol)) return 'noble-gas';
  if (SETS.post.has(symbol)) return 'post-transition';
  return 'transition';
}

const positionBySymbol = new Map<string, { row: number; column: number }>();
MAIN_ROWS.forEach((row, rowIndex) => row.forEach((symbol, columnIndex) => { if (symbol) positionBySymbol.set(symbol, { row: rowIndex + 1, column: columnIndex + 1 }); }));
ELEMENT_NAMES.slice(56, 71).forEach(([symbol], index) => positionBySymbol.set(symbol, { row: 8, column: index + 3 }));
ELEMENT_NAMES.slice(88, 103).forEach(([symbol], index) => positionBySymbol.set(symbol, { row: 9, column: index + 3 }));

export const ELEMENTS: Element[] = ELEMENT_NAMES.map(([symbol, name], index) => {
  const number = index + 1;
  const position = positionBySymbol.get(symbol) ?? { row: 1, column: 1 };
  return { number, symbol, name, category: categoryFor(symbol, number), row: position.row, column: position.column, common: COMMON.has(symbol) };
});

const keyOf = (symbols: string[]) => [...symbols].sort().join('-');
const ratio = (entries: Record<string, number>) => entries;

export const RULES: readonly Rule[] = [
  rule(['H','O'],ratio({H:2,O:1}),'Water','H₂O','Hydrogen and oxygen atoms can share electrons to make water molecules.','Two hydrogen atoms fit around one oxygen atom.','Drinking water, oceans and living cells.','2H₂ + O₂ → 2H₂O',true,'Hydrogen and oxygen can react explosively; this is a model, not an experiment.'),
  rule(['Na','Cl'],ratio({Na:1,Cl:1}),'Sodium chloride','NaCl','A repeating ionic crystal forms rather than separate little NaCl molecules.','Sodium can give an electron to chlorine, creating oppositely charged ions.','Table salt and food preservation.','2Na + Cl₂ → 2NaCl',true,'Both starting elements are hazardous; never try this reaction.'),
  rule(['C','O'],ratio({C:1,O:2}),'Carbon dioxide','CO₂','One carbon bonds with two oxygen atoms.','With plenty of oxygen, carbon commonly reaches this fully oxidized form.','Plants use it in photosynthesis; it is also a greenhouse gas.','C + O₂ → CO₂',true),
  rule(['C','O'],ratio({C:1,O:1}),'Carbon monoxide','CO','Carbon and oxygen can also form carbon monoxide when oxygen is limited.','The 1:1 ratio is different from carbon dioxide’s 1:2 ratio.','Produced by incomplete combustion.','2C + O₂ → 2CO',false,'Carbon monoxide is poisonous and cannot be detected by smell.'),
  rule(['Mg','O'],ratio({Mg:1,O:1}),'Magnesium oxide','MgO','Magnesium and oxygen form an ionic solid.','Magnesium loses two electrons while oxygen gains two.','Heat-resistant materials and some antacids.','2Mg + O₂ → 2MgO',true,'Burning magnesium is dangerously bright and hot.'),
  rule(['Ca','O'],ratio({Ca:1,O:1}),'Calcium oxide','CaO','Calcium oxide is an ionic solid sometimes called quicklime.','Calcium and oxygen balance their charges in a 1:1 ratio.','Cement and steelmaking.','2Ca + O₂ → 2CaO',true,'Calcium oxide reacts strongly with water and can cause burns.'),
  rule(['Al','O'],ratio({Al:2,O:3}),'Aluminium oxide','Al₂O₃','A tough oxide layer forms on aluminium surfaces.','Two aluminium ions balance three oxide ions.','Ceramics, abrasives and protective coatings.','4Al + 3O₂ → 2Al₂O₃',true),
  rule(['Fe','O'],ratio({Fe:2,O:3}),'Iron(III) oxide','Fe₂O₃','Fe₂O₃ represents iron(III) oxide. Real rust is a mixture of hydrated iron oxides and oxyhydroxides.','Water and oxygen promote rusting. The formula here shows a simplified oxide, so water does not appear in the atom balance.','Iron ores, pigments and polishing compounds.','4Fe + 3O₂ → 2Fe₂O₃',true,undefined,['water','oxygen']),
  rule(['Cu','O'],ratio({Cu:1,O:1}),'Copper(II) oxide','CuO','Copper can combine with oxygen to make a dark solid.','Copper and oxygen form an ionic lattice in this simplified outcome.','Ceramics, pigments and chemical research.','2Cu + O₂ → 2CuO',true),
  rule(['Zn','O'],ratio({Zn:1,O:1}),'Zinc oxide','ZnO','Zinc and oxygen form a white solid.','Zinc ions and oxide ions balance in equal numbers.','Sunscreen, rubber and skin-care products.','2Zn + O₂ → 2ZnO',true),
  rule(['Si','O'],ratio({Si:1,O:2}),'Silicon dioxide','SiO₂','Silicon and oxygen build a giant network rather than separate molecules.','Each silicon connects through oxygen atoms in a strong structure.','Quartz, sand and glass.','Si + O₂ → SiO₂',true),
  rule(['S','O'],ratio({S:1,O:2}),'Sulfur dioxide','SO₂','One sulfur atom bonds with two oxygen atoms.','This is a common sulfur oxide, though other sulfur oxides exist.','Industrial chemistry; also an air pollutant.','S + O₂ → SO₂',true,'Sulfur dioxide irritates the lungs.'),
  rule(['P','O'],ratio({P:2,O:5}),'Phosphorus pentoxide (empirical formula)','P₂O₅','Phosphorus and oxygen form a molecular oxide often written with this simplest ratio.','The actual molecular formula is commonly P₄O₁₀; P₂O₅ shows its ratio.','A powerful drying agent in industry.','P₄ + 5O₂ → P₄O₁₀',true,'Phosphorus compounds can be hazardous.'),
  rule(['N','H'],ratio({N:1,H:3}),'Ammonia','NH₃','One nitrogen shares electrons with three hydrogen atoms.','Making ammonia from the elements needs special industrial conditions and a catalyst.','Fertilizers and many chemical products.','N₂ + 3H₂ ⇌ 2NH₃',true,undefined,['heat']),
  rule(['C','H'],ratio({C:1,H:4}),'Methane','CH₄','Carbon forms four bonds to hydrogen.','Carbon has four bonding positions in this simple molecule.','Natural gas and biogas.','C + 2H₂ → CH₄',true,'Methane is flammable and a powerful greenhouse gas.'),
  rule(['H','Cl'],ratio({H:1,Cl:1}),'Hydrogen chloride','HCl','Hydrogen and chlorine form polar molecules.','Each atom contributes to one shared bond.','When dissolved in water it forms hydrochloric acid.','H₂ + Cl₂ → 2HCl',true,'Hydrogen chloride is corrosive and unsafe to make.'),
  rule(['H','S'],ratio({H:2,S:1}),'Hydrogen sulfide','H₂S','Two hydrogen atoms bond to sulfur.','Sulfur can form two bonds in this small molecule.','Used in carefully controlled industrial chemistry.','H₂ + S → H₂S',true,'Hydrogen sulfide is highly toxic.'),
  rule(['C','S'],ratio({C:1,S:2}),'Carbon disulfide','CS₂','One carbon bonds with two sulfur atoms.','Its structure is similar in shape to carbon dioxide.','Specialized industrial solvent and chemical feedstock.','C + 2S → CS₂',true,'Carbon disulfide is toxic and very flammable.'),
  rule(['Li','F'],ratio({Li:1,F:1}),'Lithium fluoride','LiF','Lithium and fluorine form an ionic crystal.','Lithium gives up one electron and fluorine accepts one.','Optics and specialized ceramics.','2Li + F₂ → 2LiF',true,'Both starting elements require professional handling.'),
  rule(['K','Cl'],ratio({K:1,Cl:1}),'Potassium chloride','KCl','Potassium and chlorine form an ionic crystal.','Their +1 and −1 ion charges balance equally.','Fertilizer and controlled medical uses.','2K + Cl₂ → 2KCl',true),
  rule(['Ca','Cl'],ratio({Ca:1,Cl:2}),'Calcium chloride','CaCl₂','One calcium ion balances two chloride ions.','Calcium loses two electrons, one to each chlorine.','De-icing and moisture control.','Ca + Cl₂ → CaCl₂',true),
  rule(['Mg','Cl'],ratio({Mg:1,Cl:2}),'Magnesium chloride','MgCl₂','One magnesium ion pairs with two chloride ions.','The charges balance as +2 and two lots of −1.','Road treatment and magnesium production.','Mg + Cl₂ → MgCl₂',true),
  rule(['Al','Cl'],ratio({Al:1,Cl:3}),'Aluminium chloride','AlCl₃','Aluminium and chlorine can form a compound in a 1:3 ratio.','Aluminium commonly has a +3 oxidation state.','Industrial catalyst and chemical manufacturing.','2Al + 3Cl₂ → 2AlCl₃',true,'It reacts strongly with moisture.'),
  rule(['Fe','S'],ratio({Fe:1,S:1}),'Iron sulfide','FeS','Iron and sulfur can form a new solid compound.','Heating helps the atoms rearrange into a compound instead of a mixture.','Geology demonstrations and chemical research.','Fe + S → FeS',true,undefined,['heat']),
  rule(['Cu','S'],ratio({Cu:1,S:1}),'Copper sulfide','CuS','Copper and sulfur can form several sulfides; CuS is one common model outcome.','Copper has multiple oxidation states, so ratios can vary.','Semiconductors and materials research.','Cu + S → CuS',true),
  rule(['Ag','Cl'],ratio({Ag:1,Cl:1}),'Silver chloride','AgCl','Silver chloride is a light-sensitive ionic solid.','Silver and chloride ions balance in a 1:1 ratio.','Historic photography and laboratory chemistry.','2Ag + Cl₂ → 2AgCl',true,'Silver compounds should not be handled casually.'),
  rule(['B','F'],ratio({B:1,F:3}),'Boron trifluoride','BF₃','Boron forms three bonds with fluorine.','Three fluorine atoms surround electron-poor boron.','Specialized industrial catalyst.','2B + 3F₂ → 2BF₃',true,'Boron trifluoride is toxic and corrosive.'),
  rule(['Na','O'],ratio({Na:2,O:1}),'Sodium oxide','Na₂O','Two sodium ions balance one oxide ion.','Each sodium loses one electron; oxygen gains two.','Specialty glass and ceramics chemistry.','4Na + O₂ → 2Na₂O',true,'Sodium and its oxide react dangerously with water.'),
  rule(['K','O'],ratio({K:2,O:1}),'Potassium oxide','K₂O','This formula balances two potassium ions with one oxide ion.','Real potassium exposed to oxygen can form several different oxides.','Used mainly as a composition value in fertilizers and glass.','4K + O₂ → 2K₂O',true,'Potassium reacts violently and is not safe to experiment with.'),
  rule(['N','O'],ratio({N:1,O:2}),'Nitrogen dioxide','NO₂','Nitrogen and oxygen can form several different gases.','The 1:2 ratio gives nitrogen dioxide in this simplified result.','Atmospheric and industrial chemistry.','N₂ + 2O₂ → 2NO₂',true,'Nitrogen dioxide is a toxic air pollutant.'),
  rule(['N','O'],ratio({N:1,O:1}),'Nitric oxide','NO','Equal numbers of nitrogen and oxygen give a different oxide.','Conditions and ratios decide which nitrogen oxide is favored.','Biological signaling and atmospheric chemistry.','N₂ + O₂ → 2NO',false,'Nitric oxide and related gases require controlled handling.'),
  rule(['Na','F'],ratio({Na:1,F:1}),'Sodium fluoride','NaF','Sodium and fluorine form an ionic crystal.','Their +1 and −1 ion charges balance in equal numbers.','Used in some toothpastes and carefully controlled water fluoridation.','2Na + F₂ → 2NaF',true,'Elemental sodium and fluorine are extremely hazardous; this is only a model.'),
  rule(['Na','Br'],ratio({Na:1,Br:1}),'Sodium bromide','NaBr','Sodium and bromine form an ionic salt.','One sodium ion balances one bromide ion.','Photography, medicine and industrial chemistry under controlled conditions.','2Na + Br₂ → 2NaBr',true,'The starting elements are hazardous and must not be combined outside a professional lab.'),
  rule(['Na','I'],ratio({Na:1,I:1}),'Sodium iodide','NaI','Sodium and iodine form a 1:1 ionic crystal.','A +1 sodium ion balances a −1 iodide ion.','Medical imaging, radiation detectors and iodide chemistry.','2Na + I₂ → 2NaI',true),
  rule(['K','F'],ratio({K:1,F:1}),'Potassium fluoride','KF','Potassium and fluorine form an ionic crystal.','Their ion charges balance in a 1:1 ratio.','Specialized glass and industrial chemistry.','2K + F₂ → 2KF',true,'Elemental potassium and fluorine are extremely hazardous.'),
  rule(['K','Br'],ratio({K:1,Br:1}),'Potassium bromide','KBr','Potassium and bromine form an ionic salt.','A +1 potassium ion balances a −1 bromide ion.','Historic photography and carefully controlled medical uses.','2K + Br₂ → 2KBr',true),
  rule(['K','I'],ratio({K:1,I:1}),'Potassium iodide','KI','Potassium and iodine form an ionic crystal.','Their +1 and −1 charges balance equally.','Iodized salt and thyroid health under proper guidance.','2K + I₂ → 2KI',true),
  rule(['Li','Cl'],ratio({Li:1,Cl:1}),'Lithium chloride','LiCl','Lithium and chlorine form an ionic crystal.','One lithium ion balances one chloride ion.','Humidity control and specialized industrial processes.','2Li + Cl₂ → 2LiCl',true,'The starting elements are hazardous.'),
  rule(['Li','O'],ratio({Li:2,O:1}),'Lithium oxide','Li₂O','Two lithium ions balance one oxide ion.','Each lithium gives one electron while oxygen accepts two.','Specialized glass, ceramics and battery research.','4Li + O₂ → 2Li₂O',true,'Lithium metal is reactive and unsafe to experiment with.'),
  rule(['Mg','S'],ratio({Mg:1,S:1}),'Magnesium sulfide','MgS','Magnesium and sulfur form an ionic solid.','Their +2 and −2 charges balance equally.','Materials research and specialized semiconductors.','Mg + S → MgS',true),
  rule(['Mg','F'],ratio({Mg:1,F:2}),'Magnesium fluoride','MgF₂','One magnesium ion balances two fluoride ions.','A +2 charge needs two −1 ions.','Optical coatings and ceramics.','Mg + F₂ → MgF₂',true),
  rule(['Ca','F'],ratio({Ca:1,F:2}),'Calcium fluoride','CaF₂','One calcium ion balances two fluoride ions.','Its ions build the crystal structure found in fluorite.','Fluorite minerals, optics and metal processing.','Ca + F₂ → CaF₂',true),
  rule(['Ca','S'],ratio({Ca:1,S:1}),'Calcium sulfide','CaS','Calcium and sulfur form an ionic solid.','Their +2 and −2 charges balance in equal numbers.','Luminescent materials and specialized industrial chemistry.','Ca + S → CaS',true),
  rule(['Al','N'],ratio({Al:1,N:1}),'Aluminium nitride','AlN','Aluminium and nitrogen form a strong ceramic solid.','Their common +3 and −3 charges balance equally.','Electronics that need to move heat efficiently.','2Al + N₂ → 2AlN',true),
  rule(['Al','S'],ratio({Al:2,S:3}),'Aluminium sulfide','Al₂S₃','Two aluminium ions balance three sulfide ions.','Two +3 charges balance three −2 charges.','Specialized materials and chemical research.','2Al + 3S → Al₂S₃',true,'It reacts with water and must be handled professionally.'),
  rule(['Si','C'],ratio({Si:1,C:1}),'Silicon carbide','SiC','Silicon and carbon form a giant, very hard network.','Strong bonds repeat throughout the solid instead of making separate molecules.','Abrasives, high-temperature electronics and telescope mirrors.','Si + C → SiC',true),
  rule(['Si','N'],ratio({Si:3,N:4}),'Silicon nitride','Si₃N₄','Silicon and nitrogen form a strong ceramic network.','Three silicon atoms and four nitrogen atoms make a charge-balanced ratio.','Engine parts, bearings and medical materials.','3Si + 2N₂ → Si₃N₄',true),
  rule(['B','O'],ratio({B:2,O:3}),'Boron oxide','B₂O₃','Boron and oxygen build a glass-forming network.','Two boron atoms balance three oxygen atoms in the simplest ratio.','Borosilicate glass and ceramic glazes.','4B + 3O₂ → 2B₂O₃',true),
  rule(['B','N'],ratio({B:1,N:1}),'Boron nitride','BN','Boron and nitrogen can form strong network solids.','They alternate in a balanced 1:1 ratio.','Heat-resistant ceramics, lubricants and electronics.','2B + N₂ → 2BN',true),
  rule(['B','S'],ratio({B:2,S:3}),'Boron sulfide','B₂S₃','Boron and sulfur can form a glassy solid.','Two boron atoms and three sulfur atoms make the simplest ratio.','Materials research and specialized chemical synthesis.','2B + 3S → B₂S₃',true,'This compound reacts with moisture and belongs only in professional labs.'),
  rule(['H','F'],ratio({H:1,F:1}),'Hydrogen fluoride','HF','Hydrogen and fluorine form strongly polar molecules.','One hydrogen bonds with one fluorine atom.','Industrial fluorine chemistry under strict controls.','H₂ + F₂ → 2HF',true,'Hydrogen fluoride can cause severe, life-threatening burns. Never attempt to make or handle it.'),
  rule(['H','Br'],ratio({H:1,Br:1}),'Hydrogen bromide','HBr','Hydrogen and bromine form polar molecules.','One hydrogen atom bonds with one bromine atom.','Industrial bromide chemistry under controlled conditions.','H₂ + Br₂ → 2HBr',true,'Hydrogen bromide is corrosive and unsafe to make.'),
  rule(['H','I'],ratio({H:1,I:1}),'Hydrogen iodide','HI','Hydrogen and iodine form polar molecules.','One hydrogen atom bonds with one iodine atom.','Specialized iodine chemistry.','H₂ + I₂ ⇌ 2HI',true,'Hydrogen iodide is corrosive and requires professional handling.'),
  rule(['Ag','Br'],ratio({Ag:1,Br:1}),'Silver bromide','AgBr','Silver bromide is a light-sensitive ionic solid.','One silver ion balances one bromide ion.','Film photography and light-sensitive materials research.','2Ag + Br₂ → 2AgBr',true,'Silver compounds and bromine require professional handling.'),
  rule(['Ag','I'],ratio({Ag:1,I:1}),'Silver iodide','AgI','Silver and iodide ions form a light-sensitive solid.','Their +1 and −1 charges balance in equal numbers.','Photography, materials research and some cloud-seeding studies.','2Ag + I₂ → 2AgI',true,'Silver compounds should not be handled casually.'),
  rule(['Zn','S'],ratio({Zn:1,S:1}),'Zinc sulfide','ZnS','Zinc and sulfur form a crystalline solid.','Their +2 and −2 ion charges balance equally.','Glow materials, pigments and optical devices.','Zn + S → ZnS',true),
  rule(['Zn','Cl'],ratio({Zn:1,Cl:2}),'Zinc chloride','ZnCl₂','One zinc ion balances two chloride ions.','A +2 zinc charge needs two −1 chloride charges.','Batteries, metal treatment and chemical manufacturing.','Zn + Cl₂ → ZnCl₂',true,'Zinc chloride is corrosive.'),
  rule(['Cu','Cl'],ratio({Cu:1,Cl:2}),'Copper(II) chloride','CuCl₂','Copper and chlorine can form a blue-green ionic solid.','Copper has more than one oxidation state; this outcome uses copper(II).','Pigments, catalysts and teaching demonstrations run by professionals.','Cu + Cl₂ → CuCl₂',true,'Copper compounds can be harmful and chlorine is toxic.'),
  rule(['Fe','Cl'],ratio({Fe:1,Cl:3}),'Iron(III) chloride','FeCl₃','Iron and chlorine can form iron(III) chloride.','Iron has multiple oxidation states, so FeCl₂ is another possible product.','Water treatment, electronics and metal etching.','2Fe + 3Cl₂ → 2FeCl₃',true,'Iron(III) chloride is corrosive and chlorine is toxic.'),
  rule(['P','Cl'],ratio({P:1,Cl:3}),'Phosphorus trichloride','PCl₃','One phosphorus bonds with three chlorine atoms.','Phosphorus can form other chlorides too; this is one reviewed outcome.','Industrial chemical manufacturing under strict controls.','P₄ + 6Cl₂ → 4PCl₃',true,'Phosphorus trichloride is toxic, corrosive and reacts with water.'),
  rule(['P','H'],ratio({P:1,H:3}),'Phosphine','PH₃','One phosphorus bonds with three hydrogen atoms.','Its shape resembles ammonia, but its chemistry is very different.','Semiconductor manufacturing under strict controls.','P₄ + 6H₂ ≙ 4PH₃',true,'Phosphine is extremely toxic and flammable; this is only a learning model.'),
  rule(['Ca','C','O'],ratio({Ca:1,C:1,O:3}),'Calcium carbonate','CaCO₃','These elements can be arranged as carbonate ions with calcium ions.','This shows a stable composition, not a direct recipe from the elements.','Chalk, limestone, shells and antacids.','Ca²⁺ + CO₃²⁻ → CaCO₃',false),
  rule(['Na','O','H'],ratio({Na:1,O:1,H:1}),'Sodium hydroxide','NaOH','This is a possible stable compound containing the selected elements.','Element selection tells composition, not a safe synthesis route.','Soap making and industrial cleaning under controlled conditions.','Na⁺ + OH⁻ ≙ NaOH',false,'Sodium hydroxide is strongly corrosive.'),
  rule(['Ca','O','H'],ratio({Ca:1,O:2,H:2}),'Calcium hydroxide','Ca(OH)₂','One calcium combines with two hydroxide groups.','The atom counts match the compound’s charge-balanced structure.','Mortar, water treatment and soil management.','Ca²⁺ + 2OH⁻ ≙ Ca(OH)₂',false,'Calcium hydroxide can irritate skin and eyes.'),
  rule(['Na','Cl','O'],ratio({Na:1,Cl:1,O:1}),'Sodium hypochlorite','NaClO','These elements can form hypochlorite ions paired with sodium.','The selected atoms identify composition, not a direct preparation method.','Disinfection products when professionally formulated.','Na⁺ + ClO⁻ ≙ NaClO',false,'Never mix cleaning products; dangerous gases can form.'),
];

function rule(symbols: string[], atomRatio: Record<string, number>, title: string, formula: string, summary: string, why: string, uses: string, equation: string, starter = false, safety?: string, required?: Condition[]): Rule {
  return { key: keyOf(symbols), ratio: atomRatio, title, formula, summary, why, uses, equation, starter, safety, required, kind: 'compound' };
}

export function normalizedRatio(counts: Record<string, number>) {
  const values = Object.values(counts).filter(n=>n>0);
  if (!values.length) return {};
  const divisor = values.reduce(gcd);
  return Object.fromEntries(Object.entries(counts).filter(([,n])=>n>0).map(([symbol, count]) => [symbol, count / divisor]));
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

function sameRatio(a: Record<string, number>, b: Record<string, number>) {
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((key) => a[key] === b[key]);
}

export function evaluateChemistry(counts: Record<string, number>, mode: ChemistryMode, conditions: Condition[]): ChemistryResult {
  const symbols = Object.keys(counts).filter((symbol) => counts[symbol] > 0);
  if (symbols.length < 2) return { kind: 'unsupported', title: 'Choose more elements', summary: 'A combination needs at least two different elements.', why: 'Select another tile from the periodic table.', tryNext: 'Try hydrogen and oxygen.' };
  const key = keyOf(symbols);

  if (key === keyOf(['Cu','Zn'])) return { kind: 'mixture', title: 'Brass alloy', summary: 'Brass is an example of a copper and zinc alloy. Composition and processing affect what material you get.', why: 'Metal atoms share a structure, but the proportions can vary.', uses: 'Musical instruments, fittings and decorations.' };
  if (key === keyOf(['C','Fe'])) return { kind: 'mixture', title: 'Iron and carbon', summary: 'Steel is an iron alloy containing a small amount of carbon. Picking these elements alone cannot identify steel.', why: 'Steel is a variable mixture with a metal structure, not a single molecule.', uses: 'Buildings, tools, vehicles and machines.' };
  if (symbols.some((symbol) => SETS.noble.has(symbol))) return { kind: 'unsupported', title: 'Usually no reaction', summary: 'Noble gases are usually unreactive. Some, including xenon, do form compounds.', why: 'They rarely gain, lose or share electrons under ordinary conditions.', tryNext: 'Try sodium and chlorine to see electron transfer.' };
  if (key === keyOf(['C','H','O'])) return { kind: 'multiple', title: 'Thousands of possibilities', summary: 'Carbon, hydrogen and oxygen can make sugars, alcohols, acids and many other compounds.', why: 'Atom counts and structures matter. The three element names alone do not identify one product.', tryNext: 'Try a 1:4 carbon-to-hydrogen ratio without oxygen to explore methane.' };
  if (key === keyOf(['H','N','O'])) return { kind: 'multiple', title: 'Several families are possible', summary: 'These elements appear in nitric acid, ammonium compounds and many biological molecules.', why: 'Ratios, bonding structure and reaction conditions determine the product.', tryNext: 'Remove oxygen and try nitrogen with three hydrogen atoms.' };

  const candidates = RULES.filter((candidate) => candidate.key === key);
  if (!candidates.length) return { kind: 'unsupported', title: 'No reviewed outcome yet', summary: 'These elements may have chemistry, but this learning model does not have enough reviewed information to name a product safely.', why: 'Element selection alone often cannot predict a real reaction.', tryNext: 'Try one of the glowing common-element combinations.' };

  const selected = mode === 'starter' ? candidates.find((candidate) => candidate.starter) ?? candidates[0] : candidates.find((candidate) => sameRatio(candidate.ratio, normalizedRatio(counts)));
  if (!selected) {
    const examples = candidates.map((candidate) => `${candidate.formula} uses ${Object.entries(candidate.ratio).map(([symbol, count]) => `${count} ${symbol}`).join(' + ')}`).join('; ');
    return { kind: 'multiple', title: 'No formula match at this ratio', summary: `No single formula in this lab matches those proportions. A real sample could contain several substances or leftover ingredients.`, why: examples, tryNext: `Adjust the atom counters to match one of those ratios.` };
  }
  const missing = selected.required?.filter(item => !conditions.includes(item)) ?? [];
  const context = selected.formula === 'Fe₂O₃' ? 'The rust challenge looks for water and oxygen. Iron(III) oxide can also exist without water.'
    : selected.formula === 'NH₃' ? 'The heat switch is only one clue. Industrial ammonia production also uses pressure and a catalyst.'
    : selected.required?.length ? 'The challenge uses heat as a clue. It does not predict whether a reaction starts.'
    : 'The switches do not change this formula lookup. Real conditions can change the products.';
  if (mode === 'expanded' && missing.length) return { ...selected, context, kind: 'possible', title: selected.title+' · missing clues', summary: selected.summary+' Look for '+missing.join(' and ')+' in this scenario.', tryNext:'Switch on '+missing.join(' and ')+' to explore the scenario.' };
  return { ...selected, context: mode === 'expanded' ? context : undefined, kind: 'compound' };
}

export function elementBySymbol(symbol: string) {
  return ELEMENTS.find((element) => element.symbol === symbol);
}

export function starterPartners(symbol: string): string[] {
  const partners = new Set<string>();
  for (const candidate of RULES) {
    if (!candidate.starter) continue;
    const symbols = candidate.key.split('-');
    if (symbols.includes(symbol)) symbols.filter((item) => item !== symbol).forEach((item) => partners.add(item));
  }
  if (symbol === 'Cu') partners.add('Zn');
  if (symbol === 'Zn') partners.add('Cu');
  if (symbol === 'Fe') partners.add('C');
  if (symbol === 'C') partners.add('Fe');
  return [...partners].sort((a, b) => (elementBySymbol(a)?.number ?? 999) - (elementBySymbol(b)?.number ?? 999));
}
