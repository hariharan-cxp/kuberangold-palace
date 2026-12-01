export type Product = readonly [name: string, image: string, query: string, price: string, originalPrice?: string];
type HeroSlide = readonly [title: string, description: string, action: string, query: string, image: string, alt: string, position: string];

export function media(filename: string) {
  return `/storefront-reference/${filename}`;
}

export function collection(query = "") {
  const category = query.toLowerCase();
  if (category === "gold" || category === "silver") return `/#${category}-jewellery`;
  if (["chains", "nosepins", "necklaces", "earrings", "rings", "bangles", "pendants"].includes(category)) {
    return `/#${category}`;
  }
  return "/#collections";
}

export const heroSlides = [
  ["Gold for Every Day", "Delicate necklaces, polished rings and more.", "Explore gold jewellery", "Gold", "hero-layered-gold.jpg", "Layered gold necklaces, rings and a bracelet", "center 54%"],
  ["Gold After Dark", "A soft-coloured pendant and sculptural rings.", "Explore pendants", "Pendants", "hero-gold-pendant-editorial.jpg", "Gold rings, a bracelet and a pendant against black clothing", "center 48%"],
  ["Make It a Statement", "Bold rings and a pendant with character.", "Explore rings", "Rings", "hero-eric-fung.jpg", "Gold rings and a statement pendant worn with a black top", "center"],
  ["The Simple Gold Chain", "An easy piece to wear on its own or layer.", "Explore chains", "Chains", "hero-natalie-sysko.jpg", "A gold chain worn with an open white shirt", "center"],
] satisfies readonly HeroSlide[];

export const trending = [
  ["Rainbow Dots 18 kt Rose Gold Bracelet", "large_palace-ECOM0063.jpeg", "Bracelets", "₹32,881", "₹36,414.11"],
  ["Petal Twist Hoops Gold Earrings", "large_palace-SJA6595.jpeg", "Earrings", "₹39,870", "₹43,463.65"],
  ["Radiant Floral 18 KT hoops Gold earrings", "large_palace-Gold-Earring--JANQSK-rAV2_1.jpeg", "Earrings", "₹37,358", "₹41,883.54"],
  ["Leaf Elegance 18 kt Diamond Earrings", "large_palace-Diamond-Earring--JA2X6Q-uKZm.jpeg", "Earrings", "₹70,449", "₹84,288.03"],
  ["Ruby Link Dangle Gold Earrings", "large_palace-Gold-Earring--JAMZ7B-ZSeU_1.jpeg", "Earrings", "₹35,801", "₹38,987.30"],
  ["Dazzle Hex Hoops Gold Earrings", "large_palace-SJA6564.jpeg", "Earrings", "₹45,335", "₹49,488.03"],
  ["Scarlet Shine Hoops Gold Earrings", "large_palace-SJA6557.jpeg", "Earrings", "₹36,073", "₹39,366.55"],
  ["Green Bloom Accent 18KT Gold Earrings", "large_palace-Gold-Earring--JA703A-fUkl_1.jpeg", "Earrings", "₹27,156", "₹30,411.14"],
  ["elegant floral hoops Gold Earrings", "large_palace-BDJA1139.jpeg", "Earrings", "₹79,256", "₹85,440.91"],
  ["Pastel Bloom Drop 18 KT Gold Necklace", "large_palace-ECOM286.jpeg", "Necklaces", "₹75,777", "₹83,967.40"],
  ["Green Radiance Gold Earrings", "large_palace-Gold-Earring--JA3RSR-U6VV_1.jpeg", "Earrings", "₹33,546", "₹36,450.40"],
  ["Black Sparkle Link 18 KT Gold Necklace", "large_palace-image1_b2fbe30ac8f2.jpeg", "Necklaces", "₹75,541", "₹82,362.10"],
  ["abstract sparkling hoops Gold Earrings", "large_palace-BDJA1146.jpeg", "Earrings", "₹63,328", "₹68,287.07"],
  ["Colour Bloom Hoops Gold Earrings", "large_palace-SJA6594.jpeg", "Earrings", "₹44,425", "₹48,462.63"],
  ["Contemporary white stone Gold Earrings", "large_palace-BDJA1185_1.jpeg", "Earrings", "₹39,765", "₹42,932.91"],
] satisfies readonly Product[];

export const bestPicksMobile = [
  ["Gold Charm Ring", "large_palace-Gold-Ring--JANCGK-DWJS.jpeg", "Rings", "₹24,375", "₹26,374.28"],
  ["Ruby Square Glow 22 KT Gold Earrings", "large_palace-Gold-Earring--JASVV4-oY36.jpeg", "Earrings", "₹24,494", "₹26,675.82"],
  ["18KT Yellow Gold Sparkle Star Bugadi", "large_palace-Gold-Earring--JANOLA-UTKy_1.jpeg", "Earrings", "₹15,500", "₹17,293.67"],
  ["Twist of Brilliance 18 KT Gold Ring", "large_palace-image3_c2135b375c3f.jpeg", "Rings", "₹17,362", "₹18,874.85"],
  ["Green Red Spark 18KT Second Studs with Swarovski Crystal", "large_palace-Gold-Stud--JAAS0C-zE2u.jpeg", "Gold", "₹11,796", "₹13,149.05"],
  ["Blush Loop Elegance 22KT Gold Ring", "large_palace-Gold-Ring--JAMR30-IMaI.jpeg", "Rings", "₹19,813", "₹21,546.84"],
  ["Radiance Gold Ring", "large_palace-Gold-Ring--JAKP5G-vUVw.jpeg", "Rings", "₹16,853", "₹18,399.46"],
  ["Three Petal Ruby Blossom 22 KT Earrings.", "large_palace-image1_09183cee2d30.jpeg", "Earrings", "₹22,298", "₹24,158.84"],
  ["18KT Yellow Gold Sunburst Bugadi", "large_palace-Gold-Earring--JAC4EU-UIgK_1.jpeg", "Earrings", "₹13,426", "₹14,951.78"],
] satisfies readonly Product[];

export const bestPicks = [
  ["Green Stone Twin Drop 22 KT Gold Earrings", "large_palace-image1_0e6494858eef.jpeg", "Earrings", "₹24,055", "₹26,114.54"],
  ["Sparkling Beadline 18 KT Gold Ring", "large_palace-image3_71e7c6d8672e.jpeg", "Rings", "₹12,551", "₹13,653.09"],
  ["Celestial Peacock Green Blue 14 kt Gold Ring", "large_palace-Gold-Ring--JAOHX1-eVos_1.jpeg", "Rings", "₹20,570", "₹23,224.04"],
  ["Emerald Cherry Bloom 18KT Precious Stone Ring", "large_palace-Gold-Ring--JABKBS-Gkhi.jpeg", "Rings", "₹24,279", "₹26,790.70"],
  ["Angel Heart 18 kt Rose Gold Earrings", "large_palace-Gold-Earring--JAAJVK-Oszm_1.jpeg", "Earrings", "₹24,455", "₹26,998.31"],
  ["Royal Petal Spark 22 KT Gold Jhumka", "large_palace-image1_982ce00e2989.jpeg", "Earrings", "₹18,123", "₹19,663.62"],
  ["Hexagonal Black Stone Designer 22 KT Gold Earrings", "large_palace-image1_b60fc173a1a8.jpeg", "Earrings", "₹18,856", "₹20,455.24"],
  ["Blue Sapphire Peak Brilliance 18 KT Precious Stone Pendant", "large_palace-Gold-Pendant--JAXRE9-tCvX.jpeg", "Pendants", "₹21,299", "₹23,204.49"],
  ["Blush Glow 18 kt Rose Gold Ring", "large_palace-Gold-Ring--JAROW0-CB3J.jpeg", "Rings", "₹17,466", "₹19,124.51"],
  ["Ruby Red Floral 18KT Second Studs with Swarovski Crystal", "large_palace-Gold-Stud--JAQQDR-lPfh.jpeg", "Gold", "₹10,161", "₹11,319.02"],
  ["Ivory Dewdrop 18 kt Rose Gold Ring", "large_palace-Gold-Ring--JAP2I9-R8WO.jpeg", "Rings", "₹13,903", "₹15,220.32"],
  ["Royal Green Red Shine 18KT Second Studs with Swarovski Crystal", "large_palace-Gold-Stud--JAH1Z5-r6uU.jpeg", "Gold", "₹14,542", "₹16,219.61"],
  ["Classic Halo Enamel 18 kt Rose Gold Bracelet", "large_palace-SJA6762.jpeg", "Bracelets", "₹24,696", "₹27,140.27"],
  ["Four-Stone Square 18KT Second Studs with Swarovski Crystal", "large_palace-Gold-Stud--JA716U86-VxUN.jpeg", "Gold", "₹9,733", "₹10,836.48"],
  ["Teen Charm Gold Ring", "large_palace-Gold-Ring--JAH4QK-mPCB.jpeg", "Rings", "₹22,740", "₹24,516.86"],
] satisfies readonly Product[];

export const curated = [
  ["Twin Ball Classic 22 KT Kids Gold Bangle", "large_palace-image1_be25366c3965.jpeg", "Bangles", "₹43,214", "₹45,877.66"],
  ["Royal Blue Charm 18 kt Gold Necklace", "large_palace-ECOM251.jpeg", "Necklaces", "₹59,860", "₹66,473.88"],
  ["Floral Lattice Majesty 22 KT Gold Bracelet", "large_palace-Gold-Bangle--JAEM0D-2Rzo.jpeg", "Bangles", "₹1,29,894", "₹1,40,848.62"],
  ["Olive Sparkle 18 kt Gold Bangle", "large_palace-Gold-Bangle--JAEGGE-2Fe6.jpeg", "Bangles", "₹67,847", "₹75,337.03"],
  ["Floral motif stone ring", "large_palace-Gold-Ring--JAHWHI-ZYdJ_1.jpeg", "Rings", "₹73,607", "₹79,059.07"],
  ["charming minimalistic gold Ring", "large_palace-Gold-Ring--JAQCJ6-nTYS.jpeg", "Rings", "₹31,122", "₹33,436.30"],
  ["Classic Faith 22 KT Gold Cross Pendant", "large_palace-image1_347d0dea3775.jpeg", "Pendants", "₹38,471", "₹41,488.33"],
] satisfies readonly Product[];

