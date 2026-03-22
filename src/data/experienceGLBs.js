// src/data/experienceGLBs.js

// GLB asset URLs (Vite will hash these at build time)
import avayaGLB         from "../assets/exp-glbs/avaya.glb";
import blawGLB          from "../assets/exp-glbs/bloomberg-law.glb";
import btermGLB         from "../assets/exp-glbs/bloomberg-terminal.glb";
import bnyGLB           from "../assets/exp-glbs/bny.glb";
import cbsGLB           from "../assets/exp-glbs/cbsnews.glb";
import christiesGLB     from "../assets/exp-glbs/christies.glb";
import cogniacGLB       from "../assets/exp-glbs/cogniac.glb";
import digitalisGLB     from "../assets/exp-glbs/digitalis.glb";
import kpmgGLB          from "../assets/exp-glbs/kpmg.glb";
import marshGLB         from "../assets/exp-glbs/marsh.glb";
import nbcuGLB          from "../assets/exp-glbs/nbcu.glb";
import novartisGLB      from "../assets/exp-glbs/novartis.glb";
import pruGLB           from "../assets/exp-glbs/pru.glb";
import razorfishGLB     from "../assets/exp-glbs/razorfish.glb";
import schwabGLB        from "../assets/exp-glbs/schwab.glb";
import starwoodGLB      from "../assets/exp-glbs/starwood.glb";
import toyotaGLB        from "../assets/exp-glbs/toyota.glb";
import instinetGLB      from "../assets/exp-glbs/instinet.glb";
import newmarkGLB       from "../assets/exp-glbs/newmark.glb";
import lizclaiborneGLB  from "../assets/exp-glbs/lizclaiborne.glb";

// Tag universe (unchanged)
export const ALL_TAGS = [
  "All","Artificial Intelligence","B2B","B2C","CRE PropTech","Data Viz","FinTech",
  "Legal","Luxury","Media","Pharma","Travel"
];

// Catalog (no sideBrightness; colors/materials baked in GLBs)
const models = [
  { glbUrl: razorfishGLB,     link: "https://www.razorfish.com/",                       tags: ["B2B","B2C","Media","Data Viz","FinTech"],                                     scale: 0.3,   tiltX: 0.25, },
  { glbUrl: btermGLB,         link: "https://youtu.be/0FGZvgf8kf8?si=qnfrnrnNMzhj1x7q", tags: ["B2B","FinTech","Media","Artificial Intelligence","Data Viz","SaaS","Tech"],   scale: 0.3,   tiltX: 0.25 },
  { glbUrl: blawGLB,          link: "https://youtu.be/CH1HWNuphMA?si=CpJbbD4gmLdIGtkS", tags: ["B2B","Legal","Artificial Intelligence","Data Viz","SaaS","Tech"],             scale: 0.3,   tiltX: 0.25 },
  { glbUrl: newmarkGLB,       link: "https://www.nmrk.com/",                            tags: ["B2B","FinTech", "Artificial Intelligence", "CRE PropTech","Data Viz"],            scale: 0.3,   tiltX: 0.25 },
  { glbUrl: schwabGLB,        link: "https://www.schwab.com/",                          tags: ["B2C","FinTech"],                                                              scale: 0.3,   tiltX: 0.25, },
  { glbUrl: pruGLB,           link: "https://www.prudential.com/",                      tags: ["B2C","FinTech"],                                                              scale: 0.3,   tiltX: 0.25, depthBoost: 1.5, sideBrightness: .9 },
  { glbUrl: cbsGLB,           link: "https://www.cbsnews.com/",                         tags: ["B2C","Media"],                                                                scale: 0.3,   tiltX: 0.25,},
  { glbUrl: nbcuGLB,          link: "https://www.nbcuniversal.com/",                    tags: ["B2C","Media"],                                                                scale: 0.3,   tiltX: 0.25, depthBoost: 1.5 },
  { glbUrl: christiesGLB,     link: "https://www.christies.com/",                       tags: ["B2C","Luxury"],                                                               scale: 0.3,   tiltX: 0.25, depthBoost: 1.5 },
  { glbUrl: toyotaGLB,        link: "https://www.toyota.com/",                          tags: ["B2C"],                                                                        scale: 0.31,  tiltX: 0.25 },
  { glbUrl: digitalisGLB,     link: "https://www.digitalis.com/",                       tags: ["B2B","Legal","Artificial Intelligence","Data Viz","SaaS","Tech"],             scale: 0.255, tiltX: 0.25, depthBoost: 1.5  },
  { glbUrl: cogniacGLB,       link: "https://www.cogniac.ai/",                          tags: ["B2B","Artificial Intelligence","Data Viz","SaaS","Tech"],                     scale: 0.33,  tiltX: 0.25 },
  { glbUrl: novartisGLB,      link: "https://www.novartis.com/",                        tags: ["B2B","Pharma"],                                                               scale: 0.31,  tiltX: 0.25, depthBoost: 1.5, sideBrightness: 1 },
  { glbUrl: marshGLB,         link: "https://www.marshmclennan.com/",                   tags: ["B2B","FinTech"],                                                              scale: 0.3,   tiltX: 0.25 },
  { glbUrl: avayaGLB,         link: "https://www.avaya.com/",                           tags: ["B2B","Tech"],                                                                 scale: 0.3,   tiltX: 0.25 },
  { glbUrl: starwoodGLB,      link: "https://www.starwoodhotels.com/",                  tags: ["B2C","Travel"],                                                               scale: 0.3,   tiltX: 0.25 , depthBoost: 1.5 },
  { glbUrl: kpmgGLB,          link: "https://www.kpmg.com/",                            tags: ["B2B","FinTech"],                                                              scale: 0.285, tiltX: 0.25 },
  { glbUrl: bnyGLB,           link: "https://www.bny.com/",                             tags: ["B2C","FinTech"],                                                              scale: 0.18,  tiltX: 0.25 },
  { glbUrl: instinetGLB,      link: "https://www.instinet.com/",                        tags: ["B2B","FinTech","Data Viz","SaaS"],                                            scale: 0.265, tiltX: 0.25, depthBoost: 1, sideBrightness: 1 },
  { glbUrl: lizclaiborneGLB,  link: "https://www.lizclaibornes.com/",                   tags: ["B2C","Luxury"],                                                               scale: 0.3,   tiltX: 0.25, depthBoost: 1.5 },
]

export default models;
