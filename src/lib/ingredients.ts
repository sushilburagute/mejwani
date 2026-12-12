import { regions } from './schema'
import { crop, type Dish } from './catalog'

const pantry: Record<string,[string,string]> = {
  'puffed-rice':['Puffed rice','चुरमुरे'], papdi:['Papdi','पापडी'],
  'green-chutney':['Green chutney','हिरवी चटणी'], 'tamarind-chutney':['Sweet tamarind chutney','चिंचेची गोड चटणी'],
  'white-peas':['Dried white peas','वाळवलेले पांढरे वाटाणे'], 'chaat-masala':['Chaat masala','चाट मसाला'],
  'spring-onion':['Spring onion','कांद्याची पात'], 'ivy-gourd':['Ivy gourd','तोंडली'],
  sugar:['Sugar','साखर'], milk:['Milk','दूध'], saffron:['Saffron','केशर'],
  maida:['Refined wheat flour','मैदा'], semolina:['Semolina','रवा'], 'poppy-seeds':['Poppy seeds','खसखस'],
  'taro-leaves':['Taro leaves','अळूची पाने'], 'chakli-bhajani':['Chakli bhajani','चकलीची भाजणी'],
  carom:['Carom seeds','ओवा'], 'roasted-gram':['Roasted split gram','डाळे'],
  'bombay-duck':['Bombay duck','बोंबील'], chicken:['Chicken','कोंबडी'],
  'stone-flower':['Stone flower','दगडफूल'], 'star-anise':['Star anise','चक्रफूल'],
  'rice-flour':['Rice flour','तांदळाचे पीठ'], 'flattened-rice':['Flattened rice','पोहे'],
  'sorghum-flour':['Jowar flour','ज्वारीचे पीठ'], 'wheat-flour':['Whole wheat flour','कणीक'],
  'coconut-milk':['Coconut milk','नारळाचे दूध'], 'dry-coconut':['Dried coconut','सुके खोबरे'],
  asafoetida:['Asafoetida','हिंग'], 'bay-leaf':['Bay leaf','तमालपत्र'], bhajani:['Bhajani','भाजणी'],
  'black-pepper':['Black pepper','काळी मिरी'], brinjal:['Brinjal','वांगी'], butter:['Butter','लोणी'],
  capsicum:['Capsicum','ढोबळी मिरची'], cardamom:['Cardamom','वेलची'], cauliflower:['Cauliflower','फुलकोबी'],
  'chana-dal':['Chana dal','हरभरा डाळ'], 'chickpea-flour':['Besan','बेसन'], 'chilli-powder':['Chilli powder','लाल तिखट'],
  cinnamon:['Cinnamon','दालचिनी'], clove:['Clove','लवंग'], coriander:['Coriander','कोथिंबीर'],
  'coriander-seeds':['Coriander seeds','धणे'], cumin:['Cumin','जिरे'], curd:['Curd','दही'],
  'curry-leaves':['Curry leaves','कढीपत्ता'], farsan:['Farsan','फरसाण'], fish:['Fish','मासे'],
  garlic:['Garlic','लसूण'], 'garlic-chutney':['Garlic chutney','लसूण चटणी'], ghee:['Ghee','तूप'],
  ginger:['Ginger','आले'], 'goda-masala':['Goda masala','गोडा मसाला'], 'green-chilli':['Green chilli','हिरवी मिरची'],
  'green-peas':['Green peas','मटार'], jaggery:['Jaggery','गूळ'], 'kala-masala':['Kala masala','काळा मसाला'],
  'kanda-lasun-masala':['Kanda lasun masala','कांदा लसूण मसाला'], lemon:['Lemon','लिंबू'],
  'malvani-masala':['Malvani masala','मालवणी मसाला'], 'melon-seeds':['Melon seeds','मगजाच्या बिया'],
  'moth-bean':['Moth bean','मटकी'], 'mustard-seeds':['Mustard seeds','मोहरी'], 'mutton-stock':['Mutton stock','मटणाचे पाणी'],
  nutmeg:['Nutmeg','जायफळ'], oil:['Oil','तेल'], onion:['Onion','कांदा'], pav:['Pav','पाव'],
  'pav-bhaji-masala':['Pav bhaji masala','पावभाजी मसाला'], potato:['Potato','बटाटा'],
  'red-chilli':['Red chilli','लाल मिरची'], sabudana:['Sabudana','साबुदाणा'], salt:['Salt','मीठ'],
  sesame:['Sesame','तीळ'], shev:['Shev','शेव'], tamarind:['Tamarind','चिंच'], tomato:['Tomato','टोमॅटो'],
  turmeric:['Turmeric','हळद'], 'varhadi-masala':['Varhadi masala','वऱ्हाडी मसाला'], water:['Water','पाणी']
}
for(const r of regions)for(const [id,en,mr] of r.crops)pantry[id]=[en,mr]
export function ingredients(dishes:Dish[]){
  const keys=new Set([...regions.flatMap(r=>r.crops.map(c=>c[0])),...dishes.flatMap(d=>d.data.ingredients.flatMap(([id])=>[id,crop(id)]))])
  return Array.from(keys).map(id=>{
    if(!Object.hasOwn(pantry,id))throw Error('Missing ingredient name for '+id)
    return {
      id,name:pantry[id],
      places:regions.filter(r=>r.crops.some(c=>c[0]===crop(id))),
      forms:[...keys].filter(key=>key!==id&&crop(key)===id),
      dishes:dishes.filter(d=>d.data.ingredients.some(c=>c[0]===id||crop(c[0])===id))
    }
  }).sort((a,b)=>a.name[0].localeCompare(b.name[0]))
}
export const ingredient=(key:string)=>pantry[key]
