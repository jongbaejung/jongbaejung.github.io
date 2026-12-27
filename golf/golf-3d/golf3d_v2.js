/* 폰스윙 골프 2 · 새 3D 엔진 (course3d 스타일) — golf-game.html 의 window.G3D 자리 교체용
   - 게임 로직(공·물리·카메라 값 cam/F/hor)은 그대로 두고, 배경(하늘·능선·지형·나무·깃발·물)만 WebGL 로 그린다.
   - 지형 재질·생김새는 /golf2/ course3d.js 에서 그대로 가져왔다(체커 페어웨이·잔디결·그린 윤곽·벙커 턱·카트길·물·나무).
   - 데이터: golf-game 의 v4 홀 데이터(GG.hole: fw·gp·bp·l·tb·cp·ip)를 받아 쓰고, 같은 코스의 풍부한
     /golf/golf-3d/data/<id>.json(세미러프·숲 제외선·seed·teeMarks·theme)이 있으면 그것으로 한 번에 그린다(없으면 v4 만으로).
   - 카메라: 기본(티샷)은 게임의 cam/F/hor 와 똑같은 투영행렬로 맞춰 2D 오버레이(공·에임선·경사점)가 그대로 겹친다.
     항공/그린/둘러보기 버튼은 시점만 바꾸며, 그때는 게임이 2D 월드 오버레이를 건너뛰고(G3D.override) 이 엔진이 공을 3D 로 그린다. */
(function(){
'use strict';
const G3D=window.G3D={on:false,ready:false,failed:false,hole:null,override:false,view:'tee'};
const GG=new Proxy({},{get:(o,k)=>(window.GG?window.GG[k]:undefined)});
const THREE_URL='https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js';

/* ---------- 풍부한 코스 데이터(/golf/golf-3d/data/*.json) 매핑: v4 코스 키 → [파일, 루프 시작 홀] ---------- */
const RICH_MAP={
cc360_1:['cc360',0],cc360_2:['cc360',9],h1_1:['h1',0],h1_2:['h1',9],jnj_1:['jnj',0],jnj_2:['jnj',9],jnj_3:['jnj',18],
kvalley_1:['kvalley',0],okcc_1:['okcc',0],arumdaun_1:['arumdaun',0],arumdaun_2:['arumdaun',9],arumdaun_3:['arumdaun',18],
gaya3_nw:['gaya',0],gaya3_c:['gaya',9],gaya3_n:['gaya',18],gaya3_se:['gaya',27],gaya3_nd:['gaya',36],gaya3_pub:['gaya',45],gb3_w:['gapyeong',0],gb3_n:['gapyeong',9],gb3_e:['gapyeong',18],kangnam300_1:['kangnam300',0],kangnam300_2:['kangnam300',9],
gv3_w:['geoje',0],gv3_e:['geoje',9],gyeongju_1:['gyeongju',0],gyeongju_2:['gyeongju',9],gyeongju_3:['gyeongju',18],gjlegend_1:['gjlegend',0],gjlegend_2:['gjlegend',9],
gjsilla_1:['gjsilla',0],gjsilla_2:['gjsilla',9],gjsilla_3:['gjsilla',18],gjsilla_4:['gjsilla',27],goryeongopel_1:['goryeongopel',0],goryeongopel_2:['goryeongopel',9],univalley_1:['univalley',0],
goyang_1:['goyang',0],gochang_1:['gochang',0],gochang_2:['gochang',9],gonjiam_1:['gonjiam',0],gonjiam_2:['gonjiam',9],
goldgreen_1:['goldgreen',0],goldnine_1:['goldnine',0],goldlake_1:['goldlake',0],goldlake_2:['goldlake',9],goldlake_3:['goldlake',18],goldlake_4:['goldlake',27],
goldenbay_1:['goldenbay',0],goldenbay_2:['goldenbay',9],goldenbay_3:['goldenbay',18],gzmudeung_1:['gzmudeung',0],gzmudeung_2:['gzmudeung',9],gzmudeung_3:['gzmudeung',18],gzmuju_1:['gzmuju',0],gzmuju_2:['gzmuju',9],
gzseonun_1:['gzseonun',0],gzseonun_2:['gzseonun',9],gzsuncheon_1:['gzsuncheon',0],gzsuncheon_2:['gzsuncheon',9],gzsuncheon_3:['gzsuncheon',18],gzsuncheon_4:['gzsuncheon',27],ah3_out:['anseongh',0],ah3_in:['anseongh',9],
ansungw_1:['ansungw',0],ansungw_2:['ansungw',9],gzora_1:['gzora',0],gzora_2:['gzora',9],gzora_3:['gzora',18],gzora_4:['gzora',27],gcjincheon_1:['gcjincheon',0],gcjincheon_2:['gcjincheon',9],gcjincheon_3:['gcjincheon',18],
gzcheonan_1:['gzcheonan',0],gzcheonan_2:['gzcheonan',9],gchwarang_1:['gchwarang',0],gchwarang_2:['gchwarang',9],gzgampo_1:['gzgampo',0],gzgampo_2:['gzgampo',9],
gzgyeongnam_1:['gzgyeongnam',0],gzgyeongnam_2:['gzgyeongnam',9],gzsacheon_1:['gzsacheon',0],gzsacheon_2:['gzsacheon',9],gzsacheon_3:['gzsacheon',18],gzseonsan_1:['gzseonsan',0],gzseonsan_2:['gzseonsan',9],
gzcheongtong_1:['gzcheongtong',0],gzcheongtong_2:['gzcheongtong',9],gcq_1:['gcq',0],gcq_2:['gcq',9],gwangju_1:['gwangju',0],gwangju_2:['gwangju',9],gwangju_3:['gwangju',18],
guni_1:['guni',0],guni_2:['guni',9],gumi_1:['gumi',0],gumi_2:['gumi',9],gumi_3:['gumi',18],gumimidas_1:['gumimidas',0],
gunwiopel_1:['gunwiopel',0],gunwiopel_2:['gunwiopel',9],grandcj_1:['grandcj',0],grandcj_2:['grandcj',9],grandcj_3:['grandcj',18],grace_1:['grace',0],grace_2:['grace',9],grace_3:['grace',18],
greenhill_1:['greenhill',0],greenhill_2:['greenhill',9],glenross_1:['glenross',0],kumgang_1:['kumgang',0],kumgang_2:['kumgang',9],kumgang_3:['kumgang',18],
centerium_1:['centerium',0],centerium_2:['centerium',9],centerium_3:['centerium',18],gdroyal_1:['gdroyal',0],giheung_1:['giheung',0],giheung_2:['giheung',9],giheung_3:['giheung',18],giheung_4:['giheung',27],
spahills_1:['spahills',0],spahills_2:['spahills',9],gimcheonpodo_1:['gimcheonpodo',0],gimcheonpodo_2:['gimcheonpodo',9],gimcheonpodo_3:['gimcheonpodo',18],gs4_s:['gimpo',0],gs4_w:['gimpo',9],
ghsangrok_1:['ghsangrok',0],ghsangrok_2:['ghsangrok',9],najucc_1:['najucc',0],najuhills_1:['najuhills',0],
nambu_1:['nambu',0],nambu_2:['nambu',9],namseoul_1:['namseoul',0],namseoul_2:['namseoul',9],namandong_1:['namandong',0],namandong_2:['namandong',9],
namyangju_1:['namyangju',0],namyeoju_1:['namyeoju',0],namyeoju_2:['namyeoju',9],namyeoju_3:['namyeoju',18],namwon_1:['namwon',0],namwon_2:['namwon',9],
namchon_1:['namchon',0],namchon_2:['namchon',9],namchuncheon_1:['namchuncheon',0],namchuncheon_2:['namchuncheon',9],naejangsan_1:['naejangsan',0],naejangsan_2:['naejangsan',9],
nobel_1:['nobel',0],nobel_2:['nobel',9],nobel_3:['nobel',18],northpalm_1:['northpalm',0],northpalm_2:['northpalm',9],newseoul_1:['newseoul',0],newseoul_2:['newseoul',9],newseoul_3:['newseoul',18],newseoul_4:['newseoul',27],
newspring2_1:['newspring2',0],newspring2_2:['newspring2',9],nspring_1:['nspring',0],nspring_2:['nspring',9],nspring_3:['nspring',18],nspring_4:['nspring',27],nspring_5:['nspring',36],nk3_out:['newkorea',0],nk3_in:['newkorea',9],
diamond_1:['diamond',0],diamond_2:['diamond',9],reina_1:['reina',0],reina_2:['reina',9],daegaya_1:['daegaya',0],
daegu_1:['daegu',0],daegu_2:['daegu',9],daegu_3:['daegu',18],dybase_1:['dybase',0],dybase_2:['dybase',9],dyhills_1:['dyhills',0],dyhills_2:['dyhills',9],dyhills_3:['dyhills',18],
daehodanyang_1:['daehodanyang',0],daehodanyang_2:['daehodanyang',9],orbis_1:['orbis',0],orbis_2:['orbis',9],thenine_1:['thenine',0],
starhue_1:['starhue',0],starhue_2:['starhue',9],crosby_1:['crosby',0],crosby_2:['crosby',9],crosby_3:['crosby',18],theclassic_1:['theclassic',0],theclassic_2:['theclassic',9],
players_1:['players',0],players_2:['players',9],players_3:['players',18],theheaven_1:['theheaven',0],theheaven_2:['theheaven',9],theheaven_3:['theheaven',18],thehill_1:['thehill',0],
delpino_1:['delpino',0],delpino_2:['delpino',9],dogo_1:['dogo',0],dogo_2:['dogo',9],dongrae_1:['dongrae',0],dongrae_2:['dongrae',9],
dongbusan_1:['dongbusan',0],dongbusan_2:['dongbusan',9],dongbusan_3:['dongbusan',18],respia_1:['respia',0],dongyeoju_1:['dongyeoju',0],dongyeoju_2:['dongyeoju',9],
dwsun_1:['dwsun',0],dwsun_2:['dwsun',9],dongchon_1:['dongchon',0],dongchon_2:['dongchon',9],hillmaru_1:['hillmaru',0],hillmaru_2:['hillmaru',9],hillmaru_3:['hillmaru',18],hillmaru_4:['hillmaru',27],
dragonlake_1:['dragonlake',0],dragonlake_2:['dragonlake',9],dragonlake_3:['dragonlake',18],dreampark_1:['dreampark',0],dreampark_2:['dreampark',9],dreampark_3:['dreampark',18],dreampark_4:['dreampark',27],debeach_1:['debeach',0],debeach_2:['debeach',9],
theocean_1:['theocean',0],theocean_2:['theocean',9],tgv_1:['tgv',0],tgv_2:['tgv',9],tgv_3:['tgv',18],ladena_1:['ladena',0],ladena_2:['ladena',9],ladena_3:['ladena',18],
lavidol_1:['lavidol',0],lavie_1:['lavie',0],lavie_2:['lavie',9],lavie_3:['lavie',18],lavie_4:['lavie',27],raon_1:['raon',0],raon_2:['raon',9],raon_3:['raon',18],
raonpt_1:['raonpt',0],lahenne_1:['lahenne',0],lahenne_2:['lahenne',9],raycastle_1:['raycastle',0],raycastle_2:['raycastle',9],raycastle_3:['raycastle',18],
lakeside_1:['lakeside',0],lakeside_2:['lakeside',9],lakeside_3:['lakeside',18],lakeside_4:['lakeside',27],lakeside_5:['lakeside',36],lakeside_6:['lakeside',45],lakewood_1:['lakewood',0],lakewood_2:['lakewood',9],lakewood_3:['lakewood',18],lakewood_4:['lakewood',27],rainbow_1:['rainbow',0],rainbow_2:['rainbow',9],rainbow_3:['rainbow',18],
rexfield_1:['rexfield',0],rexfield_2:['rexfield',9],rexfield_3:['rexfield',18],lordhills_1:['lordhills',0],lordhills_2:['lordhills',9],lordhills_3:['lordhills',18],royallinks_1:['royallinks',0],royallinks_2:['royallinks',9],royallinks_3:['royallinks',18],royallinks_4:['royallinks',27],
rosebien_1:['rosebien',0],rosebien_2:['rosebien',9],rosebien_3:['rosebien',18],lottebuyeo_1:['lottebuyeo',0],lottebuyeo_2:['lottebuyeo',9],lotteskyjj_1:['lotteskyjj',0],lotteskyjj_2:['lotteskyjj',9],lotteskyjj_3:['lotteskyjj',18],lotteskyjj_4:['lotteskyjj',27],
lottegimhae_1:['lottegimhae',0],lottegimhae_2:['lottegimhae',9],lunax_1:['lunax',0],lunax_2:['lunax',6],lunax_3:['lunax',12],lunax_4:['lunax',18],route52_1:['route52',0],route52_2:['route52',9],
leaunette_1:['leaunette',0],leaunette_2:['leaunette',9],leaders_1:['leaders',0],leaders_2:['leaders',9],leaders_3:['leaders',18],rivera_1:['rivera',0],rivera_2:['rivera',9],rivera_3:['rivera',18],rivera_4:['rivera',27],
leenlee_1:['leenlee',0],leenlee_2:['leenlee',9],leenlee_3:['leenlee',18],maron_1:['maron',0],maron_2:['maron',9],masterpiece_1:['masterpiece',0],masterpiece_2:['masterpiece',9],
maestro_1:['maestro',0],maestro_2:['maestro',9],mauna_1:['mauna',0],mauna_2:['mauna',9],mauna_3:['mauna',18],midascp_1:['midascp',0],midascp_2:['midascp',9],
maple_1:['maple',0],maple_2:['maple',9],monarch_1:['monarch',0],monarch_2:['monarch',9],mocha_1:['mocha',0],mocha_2:['mocha',9],
mv4_p:['montvert',0],mv4_e:['montvert',9],mv4_a:['montvert',18],mv4_h:['montvert',27],muan_1:['muan',0],muan_2:['muan',9],muan_3:['muan',18],muan_4:['muan',27],muan_5:['muan',36],muan_6:['muan',45],muanclean_1:['muanclean',0],muanclean_2:['muanclean',9],
deogyusan_1:['deogyusan',0],deogyusan_2:['deogyusan',9],mungyeong_1:['mungyeong',0],mungyeong_2:['mungyeong',9],mynobel_1:['mynobel',0],mynobel_2:['mynobel',9],
spark_1:['spark',0],spark_2:['spark',9],myeongmiryang_1:['myeongmiryang',0],balios_1:['balios',0],balios_2:['balios',9],balios_3:['balios',18],
baekyang_1:['baekyang',0],baekje_1:['baekje',0],baekje_2:['baekje',9],baekje_3:['baekje',18],birch_1:['birch',0],birch_2:['birch',9],
venueg_1:['venueg',0],venueg_2:['venueg',9],venueg_3:['venueg',18],verthill_1:['verthill',0],verthill_2:['verthill',9],verthill_3:['verthill',18],bestvalley_1:['bestvalley',0],
bearsbest_1:['bearsbest',0],bearsbest_2:['bearsbest',9],bearsbest_3:['bearsbest',18],bc3_so:['bearcreek',0],bc3_si:['bearcreek',9],bc3_no:['bearcreek',18],bc3_ni:['bearcreek',27],basetaz_1:['basetaz',0],basetaz_2:['basetaz',9],
bora_1:['bora',0],bora_2:['bora',9],bora_3:['bora',18],westopia_1:['westopia',0],bomun_1:['bomun',0],bomun_2:['bomun',9],
boseong_1:['boseong',0],boseong_2:['boseong',9],eden_1:['eden',0],bugok_1:['bugok',0],bugok_2:['bugok',9],
busan_1:['busan',0],busan_2:['busan',9],buyoungjj_1:['buyoungjj',0],buyoungjj_2:['buyoungjj',9],buyoungjj_3:['buyoungjj',18],blackvalley_1:['blackvalley',0],blackvalley_2:['blackvalley',9],
belleforet_1:['belleforet',0],belleforet_2:['belleforet',9],blackstonejj_1:['blackstonejj',0],blackstonejj_2:['blackstonejj',9],blackstonejj_3:['blackstonejj',18],blackstone_1:['blackstone',0],blackstone_2:['blackstone',9],blackstone_3:['blackstone',18],
blueonediana_1:['blueonediana',0],blueonediana_2:['blueonediana',9],blueonediana_3:['blueonediana',18],blueonesangju_1:['blueonesangju',0],blueonesangju_2:['blueonesangju',9],blueoneyi_1:['blueoneyi',0],blueoneyi_2:['blueoneyi',9],blueoneyi_3:['blueoneyi',18],
blueheron_1:['blueheron',0],blueheron_2:['blueheron',9],bavista_1:['bavista',0],bavista_2:['bavista',9],bavista_3:['bavista',18],bavista_4:['bavista',27],bavista_5:['bavista',36],beacon_1:['beacon',0],beacon_2:['beacon',9],
victoria_1:['victoria',0],bitgoeul_1:['bitgoeul',0],southlinks_1:['southlinks',0],southlinks_2:['southlinks',9],southlinks_3:['southlinks',18],southlinks_4:['southlinks',27],southlinks_5:['southlinks',36],
sciencedd_1:['sciencedd',0],cypress_1:['cypress',0],cypress_2:['cypress',9],cypress_3:['cypress',18],cypress_4:['cypress',27],samsam_1:['samsam',0],
sangtte_1:['sangtte',0],sangtte_2:['sangtte',9],sandpine_1:['sandpine',0],sandpine_2:['sandpine',9],shinedale_1:['shinedale',0],shinedale_2:['shinedale',9],shinedale_3:['shinedale',18],
shineville_1:['shineville',0],shineville_2:['shineville',9],shambhala_1:['shambhala',0],shambhala_2:['shambhala',9],seorabeol_1:['seorabeol',0],seorabeol_2:['seorabeol',9],seorabeol_3:['seorabeol',18],seorabeol_4:['seorabeol',27],
ss3_out:['seoseoul',0],ss3_in:['seoseoul',9],sv3_out:['seowon',0],sv3_in:['seowon',9],seowonhills_1:['seowonhills',0],seowonhills_2:['seowonhills',9],seowonhills_3:['seowonhills',18],
seokjeong_1:['seokjeong',0],seokjeong_2:['seokjeong',9],sunrich_1:['sunrich',0],sun_1:['sun',0],sun_2:['sun',9],sun_3:['sun',18],
seorakplaza_1:['seorakplaza',0],seorakplaza_2:['seorakplaza',9],seolhaewon_1:['seolhaewon',0],seolhaewon_2:['seolhaewon',9],seolhaewon_3:['seolhaewon',18],seolhaewon_4:['seolhaewon',27],seolhaewon_5:['seolhaewon',36],seongmunan_1:['seongmunan',0],seongmunan_2:['seongmunan',9],
paganica_1:['paganica',0],paganica_2:['paganica',9],serenitycj_1:['serenitycj',0],serenitycj_2:['serenitycj',9],sevenvalley_1:['sevenvalley',0],sevenvalley_2:['sevenvalley',9],
yeosugd_1:['yeosugd',0],sagewood_1:['sagewood',0],sagewood_2:['sagewood',9],sagewood_3:['sagewood',18],saintfour_1:['saintfour',0],saintfour_2:['saintfour',9],saintfour_3:['saintfour',18],saintfour_4:['saintfour',27],
emerson_1:['emerson',0],emerson_2:['emerson',9],emerson_3:['emerson',18],sejongf_1:['sejongf',0],sejongf_2:['sejongf',9],sehyeon_1:['sehyeon',0],sehyeon_2:['sehyeon',9],
century21_1:['century21',0],century21_2:['century21',9],century21_3:['century21',18],century21_4:['century21',27],century21_5:['century21',36],sonowest_1:['sonowest',0],sonowest_2:['sonowest',9],sonoeast_1:['sonoeast',0],sonoeast_2:['sonoeast',9],
sophia_1:['sophia',0],sophia_2:['sophia',9],sophia_3:['sophia',18],solmoro_1:['solmoro',0],solmoro_2:['solmoro',9],solmoro_3:['solmoro',18],solmoro_4:['solmoro',27],saltbay_1:['saltbay',0],saltbay_2:['saltbay',9],
songchoo_1:['songchoo',0],songchoo_2:['songchoo',9],suwon_1:['suwon',0],suwon_2:['suwon',9],suwon_3:['suwon',18],suwon_4:['suwon',27],suncheon_1:['suncheon',0],
buyoungsc_1:['buyoungsc',0],buyoungsc_2:['buyoungsc',9],smartku_1:['smartku',0],smartku_2:['smartku',9],smartku_3:['smartku',18],skyvalley_1:['skyvalley',0],skyvalley_2:['skyvalley',9],skyvalley_3:['skyvalley',18],skyvalley_4:['skyvalley',27],
skyview_1:['skyview',0],skyview_2:['skyview',9],skyview_3:['skyview',18],star_1:['star',0],star_2:['star',9],stonegate_1:['stonegate',0],stonegate_2:['stonegate',9],
stonebeach_1:['stonebeach',0],stonebeach_2:['stonebeach',9],springdale_1:['springdale',0],springdale_2:['springdale',9],seungju_1:['seungju',0],seungju_2:['seungju',9],seungju_3:['seungju',18],
cygnus_1:['cygnus',0],cygnus_2:['cygnus',9],cygnus_3:['cygnus',18],siena_1:['siena',0],siena_2:['siena',9],ciel_1:['ciel',0],
citypark_1:['citypark',0],citypark_2:['citypark',9],silla_1:['silla',0],silla_2:['silla',9],silla_3:['silla',18],sinan_1:['sinan',0],sinan_2:['sinan',9],
sinwon_1:['sinwon',0],sinwon_2:['sinwon',9],sinwon_3:['sinwon',18],sunningpoint_1:['sunningpoint',0],sunningpoint_2:['sunningpoint',9],summit_1:['summit',0],summit_2:['summit',9],summit_3:['summit',18],
sunhill_1:['sunhill',0],sunhill_2:['sunhill',9],sunhill_3:['sunhill',18],sunhill_4:['sunhill',27],anantijungang_1:['anantijungang',0],anantijungang_2:['anantijungang',9],anantijungang_3:['anantijungang',18],anantis_1:['anantis',0],anantis_2:['anantis',9],anantis_3:['anantis',18],
ardenhill_1:['ardenhill',0],ardenhill_2:['ardenhill',9],aramir_1:['aramir',0],aramir_2:['aramir',9],aramir_3:['aramir',18],aramir_4:['aramir',27],arista_1:['arista',0],arista_2:['arista',9],
ariji_1:['ariji',0],ariji_2:['ariji',9],ariji_3:['ariji',18],asiana_1:['asiana',0],asiana_2:['asiana',9],asiana_3:['asiana',18],asiana_4:['asiana',27],asiad_1:['asiad',0],asiad_2:['asiad',9],asiad_3:['asiad',18],
acro_1:['acro',0],acro_2:['acro',9],acro_3:['acro',18],andonglake_1:['andonglake',0],andonglake_2:['andonglake',9],andongriver_1:['andongriver',0],andongriver_2:['andongriver',9],
anseong_1:['anseong',0],anseong_2:['anseong',9],asbenest_1:['asbenest',0],asbenest_2:['asbenest',9],asbenest_3:['asbenest',18],asbenest_4:['asbenest',27],anyang_1:['anyang',0],anyang_2:['anyang',9],
alp700_1:['alp700',0],alp700_2:['alp700',9],troon_1:['troon',0],troon_2:['troon',9],troon_3:['troon',18],alps_1:['alps',0],alps_2:['alps',9],
applevalley_1:['applevalley',0],yangsan_1:['yangsan',0],yangsan_2:['yangsan',9],yangsan_3:['yangsan',18],yangsandw_1:['yangsandw',0],yangsandw_2:['yangsandw',9],
yangju_1:['yangju',0],yangju_2:['yangju',9],yangjipine_1:['yangjipine',0],yangjipine_2:['yangjipine',9],yangjipine_3:['yangjipine',18],ytpc_1:['ytpc',0],ytpc_2:['ytpc',9],ytpc_3:['ytpc',18],
eodeungsan_1:['eodeungsan',0],eodeungsan_2:['eodeungsan',9],eodeungsan_3:['eodeungsan',18],edenvalley_1:['edenvalley',0],edenvalley_2:['edenvalley',9],edenblue_1:['edenblue',0],edenblue_2:['edenblue',9],edenblue_3:['edenblue',18],
edinburgh_1:['edinburgh',0],edinburgh_2:['edinburgh',9],everis_1:['everis',0],everis_2:['everis',9],everis_3:['everis',18],snd_1:['snd',0],
aone_1:['aone',0],aone_2:['aone',9],aone_3:['aone',18],ecoland_1:['ecoland',0],ecoland_2:['ecoland',9],ecoland_3:['ecoland',18],ecolian_1:['ecolian',0],
ecojecheon_1:['ecojecheon',0],ecogeochang_1:['ecogeochang',0],ecogwangsan_1:['ecogwangsan',0],
ecojs_1:['ecojs',0],elysianjj_1:['elysianjj',0],elysianjj_2:['elysianjj',9],elysianjj_3:['elysianjj',18],elysianjj_4:['elysianjj',27],msclub_1:['msclub',0],msclub_2:['msclub',9],msclub_3:['msclub',18],
yeoju_1:['yeoju',0],yeoju_2:['yeoju',9],yeoju_3:['yeoju',18],yjsun_1:['yjsun',0],yeongrang_1:['yeongrang',0],
yeongcheonopel_1:['yeongcheonopel',0],yeongcheonopel_2:['yeongcheonopel',9],yeongcheonopel_3:['yeongcheonopel',18],owners_1:['owners',0],owners_2:['owners',9],orangeyj_1:['orangeyj',0],orangeyj_2:['orangeyj',9],
oceanbeach_1:['oceanbeach',0],oceanhillsyc_1:['oceanhillsyc',0],oceanhillsyc_2:['oceanhillsyc',9],oceanhillsyc_3:['oceanhillsyc',18],oceanhillscd_1:['oceanhillscd',0],oceanhillscd_2:['oceanhillscd',9],
oceanhillsph_1:['oceanhillsph',0],oceanhillsph_2:['oceanhillsph',9],oceanhillsph_3:['oceanhillsph',18],ochang_1:['ochang',0],oakvalley_1:['oakvalley',0],oakvalley_2:['oakvalley',9],
oakhills_1:['oakhills',0],oakhills_2:['oakhills',9],o2_1:['o2',0],o2_2:['o2',9],o2_3:['o2',18],okgwa_1:['okgwa',0],
oxfield_1:['oxfield',0],oxfield_2:['oxfield',9],imperial_1:['imperial',0],imperial_2:['imperial',9],olympic_1:['olympic',0],
yongin_1:['yongin',0],yongin_2:['yongin',9],yongpyong_1:['yongpyong',0],yongpyong_2:['yongpyong',9],yong9_1:['yong9',0],
woorideul_1:['woorideul',0],woorideul_2:['woorideul',9],woojung_1:['woojung',0],woojung_2:['woojung',9],ulsan_1:['ulsan',0],ulsan_2:['ulsan',9],ulsan_3:['ulsan',18],
uljinmarine_1:['uljinmarine',0],uljinmarine_2:['uljinmarine',9],westocean_1:['westocean',0],westocean_2:['westocean',9],wellihilli_1:['wellihilli',0],wellihilli_2:['wellihilli',9],
wellington_1:['wellington',0],wellington_2:['wellington',9],wellington_3:['wellington',18],winchest_1:['winchest',0],winchest_2:['winchest',9],yuseong_1:['yuseong',0],yuseong_2:['yuseong',9],
eunhwasam_1:['eunhwasam',0],eunhwasam_2:['eunhwasam',9],uiryeongrion_1:['uiryeongrion',0],uiryeongrion_2:['uiryeongrion',9],uiryeongrion_3:['uiryeongrion',18],uiryeongeco_1:['uiryeongeco',0],
eaglemont_1:['eaglemont',0],eaglemont_2:['eaglemont',9],eaglemont_3:['eaglemont',18],evendale_1:['evendale',0],evendale_2:['evendale',9],eastern_1:['eastern',0],
eastvalley_1:['eastvalley',0],eastvalley_2:['eastvalley',9],eastvalley_3:['eastvalley',18],easthill_1:['easthill',0],easthill_2:['easthill',9],easysky_1:['easysky',0],easysky_2:['easysky',9],
midasicheon_1:['midasicheon',0],midasicheon_2:['midasicheon',9],midasicheon_3:['midasicheon',18],silkvalley_1:['silkvalley',0],silkvalley_2:['silkvalley',9],silkvalley_3:['silkvalley',18],ipo_1:['ipo',0],ipo_2:['ipo',9],
inseoul27_1:['inseoul27',0],inseoul27_2:['inseoul27',9],incheonint_1:['incheonint',0],incheonint_2:['incheonint',9],interburgo_1:['interburgo',0],interburgo_2:['interburgo',9],interburgo_3:['interburgo',18],
ildong_1:['ildong',0],ildong_2:['ildong',9],illite_1:['illite',0],illite_2:['illite',9],eleven_1:['eleven',0],eleven_2:['eleven',9],
ilsansh_1:['ilsansh',0],jayu_1:['jayu',0],jayu_2:['jayu',9],jangsu_1:['jangsu',0],jangsu_2:['jangsu',9],
jacknick_1:['jacknick',0],jacknick_2:['jacknick',9],shangrila_1:['shangrila',0],shangrila_2:['shangrila',9],shangrila_3:['shangrila',18],jeongsan_1:['jeongsan',0],jeongsan_2:['jeongsan',9],jeongsan_3:['jeongsan',18],
jeil_1:['jeil',0],jeil_2:['jeil',9],jeil_3:['jeil',18],jejucc_1:['jejucc',0],jejucc_2:['jejucc',9],zephyros_1:['zephyros',0],zephyros_2:['zephyros',9],
zensfield_1:['zensfield',0],zensfield_2:['zensfield',9],joavalley_1:['joavalley',0],jukhyang_1:['jukhyang',0],
jungmun_1:['jungmun',0],jungmun_2:['jungmun',9],jungbu_1:['jungbu',0],jungbu_2:['jungbu',9],jungwon_1:['jungwon',0],jungwon_2:['jungwon',9],jungwon_3:['jungwon',18],
jisan_1:['jisan',0],jisan_2:['jisan',9],jisan_3:['jisan',18],jinju_1:['jinju',0],jinju_2:['jinju',9],changwon_1:['changwon',0],changwon_2:['changwon',9],
changpyeong_1:['changpyeong',0],cheoin_1:['cheoin',0],cheoin_2:['cheoin',9],cheonryong_1:['cheonryong',0],cheonryong_2:['cheonryong',9],cheonryong_3:['cheonryong',18],cheonryong_4:['cheonryong',27],
sangnok_1:['sangnok',0],sangnok_2:['sangnok',9],sangnok_3:['sangnok',18],iwish_1:['iwish',0],callaite_1:['callaite',0],callaite_2:['callaite',9],
castlexjj_1:['castlexjj',0],castlexjj_2:['castlexjj',9],castlexjj_3:['castlexjj',18],castlexs_1:['castlexs',0],castlexs_2:['castlexs',9],castlepine_1:['castlepine',0],castlepine_2:['castlepine',9],
korea_1:['korea',0],korea_2:['korea',9],korea_3:['korea',18],coveswing_1:['coveswing',0],coveswing_2:['coveswing',9],kosca_1:['kosca',0],kosca_2:['kosca',9],kosca_3:['kosca',18],
crownjj_1:['crownjj',0],crownjj_2:['crownjj',9],crownjj_3:['crownjj',18],ninebridges_1:['ninebridges',0],ninebridges_2:['ninebridges',9],club72sea_1:['club72sea',0],club72sea_2:['club72sea',9],club72sea_3:['club72sea',18],club72sea_4:['club72sea',27],club72sea_5:['club72sea',36],club72sea_6:['club72sea',45],
club72sky_1:['club72sky',0],club72sky_2:['club72sky',9],clubdgg_1:['clubdgg',0],clubdgg_2:['clubdgg',9],clubdgg_3:['clubdgg',18],clubdgg_4:['clubdgg',27],boeun_1:['boeun',0],boeun_2:['boeun',9],
clubdgc_1:['clubdgc',0],clubdgc_2:['clubdgc',9],clubdgc_3:['clubdgc',18],clubmow_1:['clubmow',0],clubmow_2:['clubmow',9],clubmow_3:['clubmow',18],visionhills_1:['visionhills',0],visionhills_2:['visionhills',9],
kingsdale_1:['kingsdale',0],kingsdale_2:['kingsdale',9],kingsrock_1:['kingsrock',0],kingsrock_2:['kingsrock',9],kingsrock_3:['kingsrock',18],tani_1:['tani',0],tani_2:['tani',9],tani_3:['tani',18],tani_4:['tani',27],
tamius_1:['tamius',0],tamius_2:['tamius',9],tamius_3:['tamius',18],tiger_1:['tiger',0],tiger_2:['tiger',9],taekwang_1:['taekwang',0],taekwang_2:['taekwang',9],taekwang_3:['taekwang',18],taekwang_4:['taekwang',27],
taein_1:['taein',0],taein_2:['taein',9],taein_3:['taein',18],teddyvalley_1:['teddyvalley',0],teddyvalley_2:['teddyvalley',9],tongdo_1:['tongdo',0],tongdo_2:['tongdo',9],tongdo_3:['tongdo',18],tongdo_4:['tongdo',27],
tydw_1:['tydw',0],tydw_2:['tydw',9],trinity_1:['trinity',0],trinity_2:['trinity',9],tcloud_1:['tcloud',0],tcloud_2:['tcloud',9],
panacea_1:['panacea',0],paragio_1:['paragio',0],paragio_2:['paragio',9],pamihills_1:['pamihills',0],pamihills_2:['pamihills',9],
pineridge_1:['pineridge',0],pineridge_2:['pineridge',9],pineridge_3:['pineridge',18],pinevalley_1:['pinevalley',0],pinevalley_2:['pinevalley',9],pinebeach_1:['pinebeach',0],pinebeach_2:['pinebeach',9],pinebeach_3:['pinebeach',18],
pinecreek_1:['pinecreek',0],pinecreek_2:['pinecreek',9],pinecreek_3:['pinecreek',18],pinehills_1:['pinehills',0],pinehills_2:['pinehills',9],pinehills_3:['pinehills',18],parkvalley_1:['parkvalley',0],parkvalley_2:['parkvalley',9],
palgong_1:['palgong',0],palgong_2:['palgong',9],ferrum_1:['ferrum',0],ferrum_2:['ferrum',9],pentaview_1:['pentaview',0],
foresthill_1:['foresthill',0],foresthill_2:['foresthill',9],adonis_1:['adonis',0],adonis_2:['adonis',9],adonis_3:['adonis',18],adonis_4:['adonis',27],pocheonhills_1:['pocheonhills',0],pocheonhills_2:['pocheonhills',9],pocheonhills_3:['pocheonhills',18],
pohang_1:['pohang',0],pohang_2:['pohang',9],pureunsoljs_1:['pureunsoljs',0],pureunsoljs_2:['pureunsoljs',9],pureunsoljs_3:['pureunsoljs',18],pureunsol_1:['pureunsol',0],pureunsol_2:['pureunsol',9],pureunsol_3:['pureunsol',18],
plaza_1:['plaza',0],plaza_2:['plaza',9],plaza_3:['plaza',18],plaza_4:['plaza',27],pristine_1:['pristine',0],pristine_2:['pristine',9],princess_1:['princess',0],princess_2:['princess',9],
pinx_1:['pinx',0],pinx_2:['pinx',9],pinx_3:['pinx',18],philos_1:['philos',0],philos_2:['philos',9],philos_3:['philos',18],hallasan_1:['hallasan',0],hallasan_2:['hallasan',9],
hallimgn_1:['hallimgn',0],hallimgn_2:['hallimgn',9],hallimas_1:['hallimas',0],hallimyi_1:['hallimyi',0],hallimyi_2:['hallimyi',9],hallimyi_3:['hallimyi',18],
hanseong_1:['hanseong',0],hanseong_2:['hanseong',9],hanseong_3:['hanseong',18],hanyang_1:['hanyang',0],hanyang_2:['hanyang',9],hanyang_3:['hanyang',18],hanyang_4:['hanyang',27],hanyangpine_1:['hanyangpine',0],
hanwon_1:['hanwon',0],hanwon_2:['hanwon',9],hanwon_3:['hanwon',18],hantan_1:['hantan',0],hantan_2:['hantan',9],hpeliche_1:['hpeliche',0],hpeliche_2:['hpeliche',9],hpeliche_3:['hpeliche',18],
cheonji_1:['cheonji',0],haevichi_1:['haevichi',0],haevichi_2:['haevichi',9],haevichijj_1:['haevichijj',0],haevichijj_2:['haevichijj',9],haevichijj_3:['haevichijj',18],haevichijj_4:['haevichijj',27],
haesolia_1:['haesolia',0],haesolia_2:['haesolia',9],haesolia_3:['haesolia',18],haesley_1:['haesley',0],haesley_2:['haesley',9],haeundae_1:['haeundae',0],haeundae_2:['haeundae',9],haeundae_3:['haeundae',18],
haeundaebeach_1:['haeundaebeach',0],haeundaebeach_2:['haeundaebeach',9],happiness_1:['happiness',0],happiness_2:['happiness',9],happiness_3:['happiness',18],happiness_4:['happiness',27],solago_1:['solago',0],solago_2:['solago',9],solago_3:['solago',18],solago_4:['solago',27],
hwasan_1:['hwasan',0],hwasan_2:['hwasan',9],hwaseongsr_1:['hwaseongsr',0],hwaseongsr_2:['hwaseongsr',9],hwaseongsr_3:['hwaseongsr',18],club900_1:['club900',0],club900_2:['club900',9],club900_3:['club900',18],
hseliche_1:['hseliche',0],hseliche_2:['hseliche',9],phoenix_1:['phoenix',0],phoenix_2:['phoenix',9],whistling_1:['whistling',0],whistling_2:['whistling',9],whistling_3:['whistling',18],
hidden_1:['hidden',0],hidden_2:['hidden',9],hidden_3:['hidden',18],hilldroci_1:['hilldroci',0],hilldroci_2:['hilldroci',9]
,anesville_1:'anesville_v4.js',gunsan_1:'gunsan_v4.js',gunsan_2:'gunsan_v4.js',gunsan_3:'gunsan_v4.js',gunsan_4:'gunsan_v4.js',sunchang_1:'sunchang_v4.js',seosansu_1:'seosansu_v4.js',seosansu_2:'seosansu_v4.js',incheongrand_1:'incheongrand_v4.js',incheongrand_2:'incheongrand_v4.js',orangesd_1:'orangesd_v4.js',orangesd_2:'orangesd_v4.js'};
const RICH={},RICH_P={};
function richLoad(file){
 if(RICH[file])return Promise.resolve(RICH[file]);
 if(!RICH_P[file])RICH_P[file]=fetch('/golf/golf-3d/data/'+file+'.json',{cache:'force-cache'}).then(r=>r.ok?r.json():null).then(d=>{if(d)RICH[file]=d;return d}).catch(()=>null);
 return RICH_P[file];
}
const LINKS_KEYS=/^(uni_|gs4_|gimpo|theheaven|saltbay|seolhaewon|sandpine|delpino|yeongrang|inseoul27)/;
function isLinksKey(k){return LINKS_KEYS.test(String(k||''));}
function currentHoleInfo(){
 const c=String(GG.course||''),hi=GG.holeIdx|0;
 if(c.includes('+')){const ps=c.split('+');const k=(hi>=9&&ps[1])?ps[1]:ps[0];return {key:k,idx:hi%9};}
 return {key:c,idx:hi};
}

/* ---------- 수학 도우미 ---------- */
const clamp=(v,a,b)=>v<a?a:v>b?b:v, ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)}, mix=(a,b,t)=>a+(b-a)*t;
const rnd=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const hash=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)};
const noise=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v)};
const WATER=-.8, COL={black:'#111',blue:'#2c6fe0',white:'#fff',red:'#e2352b'};
const NOISE=`float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.;a*=.5;}return s;}`;

/* ---------- 상태 ---------- */
let THREE=null,R=null,scene=null,cam3=null,sky=null,sun=null,sunDir=null,HAZE=null;
let root=null,grp=null,ball3=null,flag=null,ipFlag=null,grassI=null,crownI=null;
let G=null,H=null,pending=null,buildToken=0,lastT=0,flyCurve=null,flyU=0,hcX=0,hcY=0,building=null,SOFT=false;
let uT={value:0},tu=null,terr=null,waterMat=null,farGround=null,MAT=null,TG=null,IMP=null,cross=null,crownMat=null,treeMat=null,grassTex=null,outerMat=null;
const grassC={x:1e9,y:0};
const sp={x:1e9,y:0,z:0};

function isLite(){return SOFT||(document.body&&document.body.classList.contains('tvLite'))}
function detectSoft(){
 try{const tc=document.createElement('canvas');const gx=tc.getContext('webgl2')||tc.getContext('webgl');if(!gx)return false;const ext=gx.getExtension('WEBGL_debug_renderer_info');const rn=String(ext?gx.getParameter(ext.UNMASKED_RENDERER_WEBGL):(gx.getParameter(gx.RENDERER)||''));const lx=gx.getExtension('WEBGL_lose_context');if(lx)lx.loseContext();return /swiftshader|llvmpipe|software|basic render|mesa offscreen/i.test(rn)}catch(e){return false}
}

/* ---------- 로딩 ---------- */
function load(){
 if(window.THREE){init();return}
 const s=document.createElement('script');s.src=THREE_URL;s.async=true;s.onload=init;s.onerror=()=>{G3D.failed=true};document.head.appendChild(s);
}
function init(){
 try{
  THREE=window.THREE;SOFT=detectSoft();
  const cv=document.getElementById('cv');
  const gl=document.createElement('canvas');gl.id='cv3';
  gl.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:0;pointer-events:none;display:block';
  if(cv&&cv.parentNode)cv.parentNode.insertBefore(gl,cv);else document.body.appendChild(gl);
  if(cv&&getComputedStyle(cv).zIndex==='auto')cv.style.zIndex='1';
  R=new THREE.WebGLRenderer({canvas:gl,antialias:!SOFT,powerPreference:'high-performance'});
  if('outputColorSpace' in R)R.outputColorSpace=THREE.SRGBColorSpace;
  R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.shadowMap.autoUpdate=false;
  scene=new THREE.Scene();cam3=new THREE.PerspectiveCamera(48,1,.25,6000);cam3.rotation.order='YXZ';
  HAZE=new THREE.Color('#c6dbe6');sunDir=new THREE.Vector3(-.55,.62,.42).normalize();
  scene.fog=new THREE.Fog(HAZE,260,2300);
  scene.add(new THREE.HemisphereLight('#d6e9ff','#6f7a4a',1.45));
  sun=new THREE.DirectionalLight('#fff1d6',2.9);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.0006;sun.shadow.normalBias=.06;
  Object.assign(sun.shadow.camera,{left:-110,right:110,top:110,bottom:-110,near:10,far:700});scene.add(sun,sun.target);

  /* 하늘 */
  const skyFrag=SOFT
   ?`varying vec3 d;uniform vec3 sd;void main(){vec3 n=normalize(d);float h=max(n.y,0.);vec3 c=mix(vec3(.70,.82,.90),vec3(.25,.48,.78),pow(clamp(h*1.5,0.,1.),.7));float s=max(dot(n,sd),0.);c+=vec3(1.,.9,.75)*pow(s,60.)*.25;gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}`
   :NOISE+`varying vec3 d;uniform vec3 sd;uniform float uT;void main(){vec3 n=normalize(d);float h=max(n.y,0.);
   vec3 c=mix(vec3(.56,.70,.79),vec3(.10,.29,.60),pow(clamp(h*1.7,0.,1.),.62));
   float s=max(dot(n,sd),0.);c+=vec3(1.,.82,.55)*(pow(s,900.)*3.+pow(s,12.)*.12);
   vec2 p=n.xz/(h+.16);float f=fbm(p*1.15+uT*.004);float k=smoothstep(.5,.78,f)*smoothstep(.015,.22,h);
   float sh=fbm(p*1.15+sd.xz*.22);c=mix(c,mix(vec3(.97),vec3(.66,.72,.79),smoothstep(.4,.8,sh)),k*.85);
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
   }`;
  sky=new THREE.Mesh(new THREE.SphereGeometry(SOFT?2000:4500,SOFT?16:32,SOFT?10:20),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{uT,sd:{value:sunDir}},
   vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:skyFrag}));
  scene.add(sky);

  /* 텍스처·재질 (THREE 로드 뒤에 만든다) */
  grassTex=makeGrassTex();cross=makeCross();initTrees();MAT={grass:plantMat('grass','.05')};
  tu={m1:{value:null},m2:{value:null},nm:{value:null},gt:{value:grassTex},bb:{value:new THREE.Vector4()},dir:{value:new THREE.Vector2(0,1)},uRy:{value:0},uT};
  buildTerrainMaterial();
  waterMat=new THREE.ShaderMaterial({uniforms:{uT,sd:{value:sunDir},fc:{value:HAZE},fr:{value:new THREE.Vector2(260,2300)}},vertexShader:'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
   fragmentShader:NOISE+`varying vec3 w;uniform float uT;uniform vec3 sd,fc;uniform vec2 fr;void main(){vec3 v=normalize(cameraPosition-w);float D=distance(cameraPosition,w);float k=mix(.10,.018,smoothstep(20.,350.,D));
   vec2 p=w.xz;float a=vn(p*.9+uT*vec2(.5,.3)),b=vn(p*.9+vec2(.4,0.)+uT*vec2(.5,.3)),c=vn(p*.9+vec2(0.,.4)+uT*vec2(.5,.3));float a2=vn(p*.17-uT*.12),b2=vn(p*.17+vec2(.3,0.)-uT*.12),c2=vn(p*.17+vec2(0.,.3)-uT*.12);
   vec3 n=normalize(vec3((a-b)*k*4.+(a2-b2)*k*3.,1.,(a-c)*k*4.+(a2-c2)*k*3.));float f=.03+.97*pow(1.-max(dot(n,v),0.),5.);vec3 r=reflect(-v,n);r.y=abs(r.y);
   vec3 s=mix(vec3(.56,.70,.79),vec3(.12,.31,.60),pow(clamp(r.y*1.7,0.,1.),.62));vec3 deep=mix(vec3(.018,.100,.150),vec3(.030,.150,.190),a2);
   vec3 o=mix(deep,s,clamp(f*1.05+.05,0.,1.));o+=vec3(1.,.9,.7)*pow(max(dot(r,sd),0.),260.)*1.2;o=mix(o,fc,smoothstep(fr.x,fr.y,D));gl_FragColor=vec4(o,1.);
   #include <colorspace_fragment>
   }`});
  farGround=new THREE.MeshLambertMaterial({color:'#4f6b3a'});outerMat=new THREE.MeshLambertMaterial({color:'#4f6b3a'});
  const sea=new THREE.Mesh(new THREE.RingGeometry(900,4400,64),waterMat);sea.rotation.x=-Math.PI/2;sea.position.y=-1.4;scene.add(sea);sky.userData.sea=sea;

  /* 공(오버레이 시점에서만 보이는 3D 공) */
  ball3=new THREE.Mesh(new THREE.SphereGeometry(.045,18,12),new THREE.MeshLambertMaterial({color:'#fff',emissive:'#888'}));ball3.visible=false;scene.add(ball3);

  G3D.ready=true;G3D.resize();bindCamBar();
  if(pending){const h=pending;pending=null;G3D.build(h)}
  else checkHome3D();
  setInterval(checkHome3D,700);
 }catch(e){console.warn('G3D v2 초기화 실패',e);G3D.failed=true}
}

/* ---------- 텍스처 ---------- */
function canvasTex(w,h,draw,rep){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t}
function makeGrassTex(){return canvasTex(512,512,(g,w,h)=>{g.fillStyle='#808080';g.fillRect(0,0,w,h);const r=rnd(3);for(let i=0;i<26000;i++){const x=r()*w,y=r()*h,l=3+r()*9,a=-1.57+(r()-.5)*1.5,v=r()<.5?40+r()*60:150+r()*90;g.strokeStyle=`rgba(${v},${v},${v},.38)`;g.lineWidth=.8+r();for(const[ox,oy]of[[0,0],[-w,0],[0,h],[-w,h]]){g.beginPath();g.moveTo(x+ox,y+oy);g.lineTo(x+ox+Math.cos(a)*l,y+oy+Math.sin(a)*l);g.stroke();if(x+l<w&&y-l>0)break}}},true)}
function makeCross(){const p=[],n=[],u=[],x=[];[0,Math.PI/2].forEach((a,k)=>{const c=Math.cos(a)/2,s=Math.sin(a)/2;p.push(-c,0,-s,c,0,s,c,1,s,-c,1,-s);for(let i=0;i<4;i++)n.push(0,1,0);u.push(0,0,1,0,1,1,0,1);x.push(k*4,k*4+1,k*4+2,k*4,k*4+2,k*4+3)});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(x);return g}
function tuft(kind){return canvasTex(256,256,(g,w,h)=>{const r=rnd(kind.length*7+5);
 const blade=(x,top,lean,c,lw)=>{g.strokeStyle=c;g.lineWidth=lw;g.beginPath();g.moveTo(x,h+4);g.quadraticCurveTo(x+lean*.15,h-(h-top)*.55,x+lean,top);g.stroke()};
 if(kind==='reed'){for(let i=0;i<150;i++){const u=(r()+r()+r())/3-.5,x=w/2+u*w*1.05,q=1-Math.abs(u)*1.5,top=h*(1-(.30+r()*.60)*q),lean=u*60+(r()-.5)*44,v=r(),k=.72+r()*.38;blade(x,top,lean,v<.3?`rgb(${128*k},${134*k},${74*k})`:v<.6?`rgb(${168*k},${142*k},${92*k})`:`rgb(${204*k},${180*k},${128*k})`,1.3+r()*1.3);if(r()<.36&&q>.45){g.save();g.translate(x+lean,top);g.rotate(lean*.014);for(let t=0;t<1;t+=.045){g.fillStyle=`rgba(${(206+r()*34)*k+24},${(184+r()*30)*k+22},${(142+r()*30)*k+18},.85)`;g.fillRect((r()-.5)*8*Math.sin(t*3)-1,-4+t*34,2.6,3.4)}g.restore()}}}
 else if(kind==='rust'){for(let i=0;i<330;i++){const a=(r()-.5)*2.5,l=h*(.3+r()*.6),x=w/2+(r()-.5)*90,k=.75+r()*.45;blade(x,h-Math.cos(a)*l,Math.sin(a)*l*.7,r()<.66?`rgb(${166*k},${92*k},${50*k})`:`rgb(${166*k},${138*k},${72*k})`,1.8)}}
 else{for(let i=0;i<95;i++){const x=w/2+(r()-.5)*w*.72,k=.8+r()*.45;blade(x,h*(1-(.35+r()*.6)),(r()-.5)*70,`rgb(${122*k},${146*k},${66*k})`,2.2+r()*1.8)}}})}
function plantMat(kind,sway){const t=tuft(kind);t.colorSpace=THREE.SRGBColorSpace;const m=new THREE.MeshLambertMaterial({map:t,alphaTest:.32,side:THREE.DoubleSide});m.onBeforeCompile=s=>{s.uniforms.uT=uT;s.vertexShader='uniform float uT;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\n vec4 ip=instanceMatrix*vec4(0.,0.,0.,1.);float wv=sin(uT*1.7+ip.x*.13+ip.z*.17)+.5*sin(uT*3.1+ip.x*.5);transformed.x+=wv*${sway}*uv.y*uv.y;`);
 s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);vec3 nonPerturbedNormal=normal;')};return m}
const lam=(c,o)=>new THREE.MeshLambertMaterial({color:c,...o});

function buildTerrainMaterial(){
 terr=new THREE.MeshLambertMaterial();
 terr.onBeforeCompile=s=>{Object.assign(s.uniforms,tu);
  s.vertexShader='varying vec3 wp;varying float vy;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwp=(modelMatrix*vec4(position,1.)).xyz;vy=position.y;');
  s.fragmentShader='varying vec3 wp;varying float vy;uniform sampler2D m1,m2,nm,gt;uniform vec4 bb;uniform vec2 dir;uniform float uRy;vec4 A,B;float fd;\n'+NOISE+`
  float ed(float v){float w=clamp(fwidth(v)*.8,.015,.45);return smoothstep(.5-w,.5+w,v);}
  float stripe(float v,float w){float f=fwidth(v/w)+.03;float t=abs(fract(v/w*.5)-.5)*2.;return smoothstep(.5-f,.5+f,t);}
  `+s.fragmentShader.replace('#include <map_fragment>',`
  vec2 q=vec2(wp.x,-wp.z),uv0=(q-bb.xy)/bb.zw;A=texture2D(m1,uv0);B=texture2D(m2,uv0);
  float cd=distance(wp,cameraPosition);fd=1.-smoothstep(15.,130.,cd);
  float g1=texture2D(gt,q*.55).r-.5,g2=texture2D(gt,q*.13+.3).r-.5,g3=texture2D(gt,q*.031).r-.5;
  float n1=fbm(q*.045),n2=vn(q*.35),n3=fbm(q*.012+7.);
  float D=g1*fd*1.25+g2*(.55+.45*fd)+g3*.5;
  vec3 rough=mix(vec3(.060,.118,.022),vec3(.105,.160,.038),smoothstep(.3,.72,n1));rough=mix(rough,vec3(.16,.17,.06),smoothstep(.55,.8,n3)*.35);rough*=1.+D*1.15+(n2-.5)*.25;
  vec3 semi=mix(vec3(.070,.165,.024),vec3(.105,.205,.036),n1)*(1.+D*.95);
  vec2 al=vec2(dot(q,dir),dot(q,vec2(dir.y,-dir.x)));float r1=al.x*.80+al.y*.6,r2=al.x*.8-al.y*.6;
  float st=stripe(r1,9.)*.5+stripe(r2,9.)*.5;
  vec3 fw=vec3(.150,.300,.052)*(.86+.26*st)*(1.+D*.5+(n1-.5)*.22);
  vec3 tee=vec3(.135,.285,.050)*(.9+.2*stripe(q.x,1.6))*(1.+D*.4);
  vec3 gr=vec3(.205,.400,.082)*(.94+.065*stripe(al.x,2.2)+.065*stripe(al.y,2.2))*(1.+g1*fd*.22+(n1-.5)*.1);
  vec3 sand=vec3(.80,.70,.50)*(.93+.1*n2+.05*sin(q.x*9.+n2*5.+q.y*3.)*fd+(h21(floor(q*22.))-.5)*.10*fd);
  vec3 mud=mix(vec3(.105,.098,.070),vec3(.115,.140,.045),smoothstep(.42,.62,n2*.5+n1*.5))*(1.+D*.8);
  vec3 con=vec3(.40,.395,.375)*(.92+.12*n2+(h21(floor(q*14.))-.5)*.08*fd);
  float eS=ed(B.r),eF=ed(A.r),eG=ed(A.g),eB=ed(A.b),eT=ed(B.g),eP=ed(B.b),eW=smoothstep(.3,.75,A.a);
  vec3 c=mix(rough,mud,eW);c=mix(c,semi,eS);c=mix(c,fw,eF);
  c*=1.-.28*smoothstep(.16,.5,B.b)*(1.-eP)*(1.-eG);c=mix(c,con,eP*(1.-eG));
  c=mix(c,tee,eT);c=mix(c,semi*1.22,smoothstep(.12,.3,A.g)*(1.-eG)*.55);
  c=mix(c,semi*.62,smoothstep(.2,.5,A.b)*(1.-eB)*.85);
  vec3 sd2=sand*mix(.60,1.,smoothstep(.5,.86,A.b));c=mix(c,sd2,eB);c=mix(c,gr,eG);
  float wt=smoothstep(-.35,-.78,vy);c=mix(c,vec3(.10,.085,.055),wt*.85*(1.-eB));
  diffuseColor.rgb=max(c,0.);`).replace('#include <normal_fragment_begin>',`
  vec3 wn=texture2D(nm,uv0).xyz*2.-1.;float bmp=(1.-ed(A.g))*fd*.35;wn.x+=(texture2D(gt,q*.55+.01).r-texture2D(gt,q*.55).r)*bmp;wn=normalize(wn);
  vec3 normal=normalize((viewMatrix*vec4(wn,0.)).xyz);vec3 nonPerturbedNormal=normal;`)};
}

/* ---------- 능선 ---------- */
function hills(forest,seed){
 const old=sky.userData.hills;if(old){scene.remove(old);old.geometry.dispose()}
 const pos=[],col=[],idx=[],N=260,L=forest?[[2700,520,'#8ea9b6',.18],[1700,300,'#6f8f86',.12],[1050,150,'#4d7048',.05]]:[[2500,230,'#8fabb8',.3],[1700,130,'#7c9a94',.26]];
 L.forEach(([r,Hh,c,cut],k)=>{const b=pos.length/3,q=new THREE.Color(c),sd=seed*.37+k*7,lo=HAZE.clone().lerp(q,forest?.55+k*.2:.15);for(let i=0;i<=N;i++){const a=i/N*Math.PI*2,n=noise(Math.cos(a)*4+sd,Math.sin(a)*4+sd)*.62+noise(Math.cos(a)*13+sd,Math.sin(a)*13)*.27+noise(Math.cos(a)*47+sd,Math.sin(a)*47)*.11,h=Math.max(0,(n-cut)*1.5)*Hh*(forest?1:.5+.5*Math.sin(a+sd));pos.push(Math.cos(a)*r,-8,Math.sin(a)*r,Math.cos(a)*(r+h*.8),h,Math.sin(a)*(r+h*.8));col.push(lo.r,lo.g,lo.b,q.r,q.g,q.b)}for(let i=0;i<N;i++){const v=b+i*2;idx.push(v,v+1,v+2,v+1,v+3,v+2)}});
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,fog:false}));m.renderOrder=-1;scene.add(m);sky.userData.hills=m}

/* ---------- 홀 만들기: 지형 마스크 굽기 ---------- */
function blur(a,w,h,r){const o=new Float32Array(a.length),p=2*r+1;for(let k=0;k<2;k++){for(let y=0;y<h;y++){let s=0,b=y*w;for(let x=-r;x<=r;x++)s+=a[b+clamp(x,0,w-1)];for(let x=0;x<w;x++){o[b+x]=s/p;s+=a[b+Math.min(w-1,x+r+1)]-a[b+Math.max(0,x-r)]}}
 for(let x=0;x<w;x++){let s=0;for(let y=-r;y<=r;y++)s+=o[clamp(y,0,h-1)*w+x];for(let y=0;y<h;y++){a[y*w+x]=s/p;s+=o[Math.min(h-1,y+r+1)*w+x]-o[Math.max(0,y-r)*w+x]}}}return a}
function tracePoly(g,p,f){const n=p.length;let a=f(p[n-1]),b=f(p[0]);g.moveTo((a[0]+b[0])/2,(a[1]+b[1])/2);for(let i=0;i<n;i++){const c=f(p[i]),d=f(p[(i+1)%n]);g.quadraticCurveTo(c[0],c[1],(c[0]+d[0])/2,(c[1]+d[1])/2)}g.closePath()}
function bake(h){
 let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;const all=[h.bounds||[],...h.features.filter(f=>f.type==='water').map(f=>f.poly)];
 all.forEach(p=>p.forEach(([x,y])=>{x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}));
 if(x1<x0){x0=-60;x1=60;y0=-30;y1=430}
 const M=46;x0-=M;y0-=M;x1+=M;y1+=M;const res=isLite()?.75:.5,W=Math.max(8,Math.ceil((x1-x0)/res)),Hh=Math.max(8,Math.ceil((y1-y0)/res));
 const cv=document.createElement('canvas');cv.width=W;cv.height=Hh;const g=cv.getContext('2d',{willReadFrequently:true}),f=p=>[(p[0]-x0)/res,(p[1]-y0)/res],m={};
 for(const t of['fairway','green','bunker','wetland','semirough','tee','path','water']){g.fillStyle='#000';g.fillRect(0,0,W,Hh);g.fillStyle='#fff';h.features.forEach(q=>{if(q.type!==t)return;g.beginPath();tracePoly(g,q.poly,f);(q.holes||[]).forEach(k=>tracePoly(g,k,f));g.fill('evenodd')});
  const d=g.getImageData(0,0,W,Hh).data,a=new Float32Array(W*Hh);for(let i=0;i<a.length;i++)a[i]=d[i*4]/255;m[t]=blur(a,W,Hh,t==='path'||t==='bunker'||t==='tee'?1:2)}
 const pk=(a,b,c,d)=>{const o=new Uint8Array(W*Hh*4);for(let i=0;i<W*Hh;i++){o[i*4]=a[i]*255;o[i*4+1]=b[i]*255;o[i*4+2]=c[i]*255;o[i*4+3]=d[i]*255}const t=new THREE.DataTexture(o,W,Hh,THREE.RGBAFormat);t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t};
 const w=Math.ceil(x1-x0)+1,hh=Math.ceil(y1-y0)+1,smp=(a,x,y)=>a[Math.min(Hh-1,Math.round(y/res))*W+Math.min(W-1,Math.round(x/res))],ds=(a,r)=>{const o=new Float32Array(w*hh);for(let y=0;y<hh;y++)for(let x=0;x<w;x++)o[y*w+x]=smp(a,x,y);return r?blur(o,w,hh,r):o};
 const gB=ds(m.green,5),gI=ds(m.green,1),bB=ds(m.bunker,3),bI=ds(m.bunker,0),tB=ds(m.tee,2),tW=ds(m.tee,6),wI=ds(m.water,2),weB=ds(m.wetland,2),se=ds(m.semirough,4),pB=ds(m.path,1),[tH,gH]=h.elev||[1.5,1.5],z=new Float32Array(w*hh),sd=h.seed*13.7%997,isF=h.theme==='forest',fo=isF?1.5:0.75;
 // 산악 코스(큰 등고·좌우 능선) vs 링크스/해안 코스(완만한 바람 언덕·넓은 시야)
 const pnx=(h.pin&&h.pin[0])||0,pny=(h.pin&&h.pin[1])||100,hDist=Math.max(40,Math.hypot(pnx,pny)),ux=pnx/hDist,uy=pny/hDist;
 const rawElev=clamp((gH-tH)*6.5+Math.sin(sd*.73)*11.0,-16,15);
 const elevDiff=isF?rawElev:clamp(rawElev*0.32,-5.5,5.0);
 const sideWave=Math.sin(sd*1.19)*0.85;
 const midBump=Math.cos(sd*.51)*(isF?4.2:1.6);
 for(let y=0;y<hh;y++)for(let x=0;x<w;x++){const i=y*w+x,X=x+x0,Y=y+y0,s=se[i],n=noise(X*.022+sd,Y*.022),n2=noise(X*.065+sd,Y*.065);
  const proj=(X*ux+Y*uy)/hDist,tp=clamp(proj,0,1),lat=Math.abs(-X*uy+Y*ux);
  const macro=(tp*tp*(3-2*tp))*elevDiff+Math.sin(tp*Math.PI)*midBump+Math.sin(tp*Math.PI*2.2+sd*.3)*(isF?2.1:0.9);
  const sideRise=ss(isF?18:24,isF?95:110,lat)*(isF?(9.5+Math.max(0,n)*11.0+sideWave*3.0):(2.2+Math.max(0,n)*2.8))*(1-ss(.15,.75,s)*0.82);
  let v=macro+sideRise+mix(n*(isF?5.2:2.6)+n2*(isF?1.4:0.7)-.6,n*(isF?2.4:1.3)+n2*.55,s)*fo+.15;
  const edge=ss(0,30,Math.min(x,y,w-1-x,hh-1-y));v=mix(macro*.55,v,edge);
  const td=Math.hypot(X,Y),tk=tH*1.35*Math.exp(-td*td/(2*24*24));v+=tk;v+=ss(.02,.6,tB[i])*.65+ss(.02,.5,tW[i])*(.3+tH*.42);
  const gs=ss(.04,.62,gB[i]);const gBase=elevDiff+gH*.85+.4;v=mix(v,gBase+(noise(X*.06+sd,Y*.06)-.5)*1.15+(Y-pny)*.022,gs);
  v+=bB[i]*(1-bI[i])*.75*(1-gI[i]);v-=ss(.12,.95,bI[i])*(1-gI[i])*1.35;
  v=mix(v,Math.min(v,-.85+(n2-.42)*1.2),ss(.15,.75,weB[i])*(1-ss(.1,.5,s)));
  v=mix(Math.max(v,-.55+weB[i]*-.6),Math.min(macro*.35,-2.2),ss(.28,.8,wI[i])*(1-ss(.0,.35,gI[i])));if(pB[i]>.3&&v<-.45)v=mix(v,-.35,ss(.3,.6,pB[i]));z[i]=v}
 const nm=new Uint8Array(w*hh*4);for(let y=0;y<hh;y++)for(let x=0;x<w;x++){const i=y*w+x,dx=(z[y*w+Math.min(w-1,x+1)]-z[y*w+Math.max(0,x-1)])*0.62,dy=(z[Math.min(hh-1,y+1)*w+x]-z[Math.max(0,y-1)*w+x])*0.62,l=1/Math.hypot(dx,dy,1);nm[i*4]=(-dx*l*.5+.5)*255;nm[i*4+1]=(l*.5+.5)*255;nm[i*4+2]=(dy*l*.5+.5)*255;nm[i*4+3]=255}
 const nt=new THREE.DataTexture(nm,w,hh,THREE.RGBAFormat);nt.magFilter=THREE.LinearFilter;nt.minFilter=THREE.LinearMipmapLinearFilter;nt.generateMipmaps=true;nt.needsUpdate=true;
 return{x0,y0,x1:x0+W*res,y1:y0+Hh*res,res,W,Hh,m,w,hh,z,t1:pk(m.fairway,m.green,m.bunker,m.wetland),t2:pk(m.semirough,m.tee,m.path,m.water),nt}}
function at(x,y){if(!G)return 0;const fx=clamp(x-G.x0,0,G.w-1.001),fy=clamp(y-G.y0,0,G.hh-1.001),i=fx|0,j=fy|0,u=fx-i,v=fy-j,z=G.z,k=j*G.w+i;return mix(mix(z[k],z[k+1],u),mix(z[k+G.w],z[k+G.w+1],u),v)}
const inB=(x,y)=>G&&x>G.x0&&y>G.y0&&x<G.x0+G.w-1&&y<G.y0+G.hh-1;
const mkT=(t,x,y)=>{if(!G)return 0;const i=Math.round((x-G.x0)/G.res),j=Math.round((y-G.y0)/G.res);return i<0||j<0||i>=G.W||j>=G.Hh?0:G.m[t][j*G.W+i]};
const w3=(x,y,h=0)=>new THREE.Vector3(x,at(x,y)+h,-y);

function inst(geo,mat,list,sh){const m=new THREE.InstancedMesh(geo,mat,list.length),q=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0),t=new THREE.Matrix4(),p=new THREE.Vector3(),s=new THREE.Vector3(),c=new THREE.Color();list.forEach((o,i)=>{q.setFromAxisAngle(up,o.r||0);t.compose(p.set(o.x,o.z??at(o.x,o.y),-o.y),q,s.set(o.w,o.h,o.w));m.setMatrixAt(i,t);if(o.c)m.setColorAt(i,c.setRGB(...o.c))});m.castShadow=!!sh;m.frustumCulled=false;return m}

/* 나무: 활엽수·소나무 두 종류. 가까운 것은 입체, 먼 것은 같은 모양을 찍은 그림판 */
function mkTree(pine){const P=[],N=[],K=[],r=rnd(pine?21:9);const add=(g,mx,c0,c1)=>{if(g.index)g=g.toNonIndexed();g.applyMatrix4(mx);const p=g.attributes.position,n=g.attributes.normal;for(let i=0;i<p.count;i++){P.push(p.getX(i),p.getY(i),p.getZ(i));N.push(n.getX(i),n.getY(i),n.getZ(i));const t=clamp((p.getY(i)-.25)/.75,0,1);K.push(...c0.map((v,j)=>mix(v,c1[j],t)*(.82+hash(p.getX(i)*9,p.getZ(i)*9+p.getY(i)*5)*.36)))}};
 const M=(x,y,z,a,b)=>new THREE.Matrix4().makeTranslation(x,y,z).multiply(new THREE.Matrix4().makeScale(a,b,a));const bk=pine?[.125,.080,.055]:[.11,.08,.05];
 add(new THREE.CylinderGeometry(pine?.011:.016,pine?.022:.034,pine?.85:.5,6),M(0,pine?.42:.25,0,1,1),bk,bk);
 const blob=(x,y,z,s,q,i)=>{const g=new THREE.IcosahedronGeometry(1,1),p=g.attributes.position;for(let k=0;k<p.count;k++){const X=p.getX(k),Y=p.getY(k),Z=p.getZ(k),d=.74+.5*noise(X*3.1+i*7+Z*1.7,Y*3.1+Z*2.3+i);p.setXYZ(k,X*d,Y*d,Z*d);g.attributes.normal.setXYZ(k,X*.8,Y+.25,Z*.8)}add(g,M(x,y,z,s,s*q),pine?[.028,.058,.024]:[.04,.075,.018],pine?[.085,.150,.052]:[.135,.215,.05])};
 if(pine)for(let i=0;i<8;i++){const a=i*2.4,h=.52+i*.058,w=.19*(1.15-i*.085);blob(Math.cos(a)*w*.8,h,Math.sin(a)*w*.8,w,.42,i)}else for(let i=0;i<9;i++){const a=i*2.4,rr=i?.17+r()*.08:0;blob(Math.cos(a)*rr,.42+i*.053,Math.sin(a)*rr,.16+r()*.07,.82,i)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(K,3));return g}
function initTrees(){
 treeMat=new THREE.MeshLambertMaterial({vertexColors:true});TG=[mkTree(false),mkTree(true)];
 IMP=TG.map(g=>{const s=new THREE.Scene(),c=new THREE.OrthographicCamera(-.5,.5,1.02,-.02,-3,3),rt=new THREE.WebGLRenderTarget(256,256,{generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter}),m=new THREE.Mesh(g,treeMat);s.add(m,new THREE.HemisphereLight('#e6f0ff','#75804f',2.3));const l=new THREE.DirectionalLight('#fff1d6',1.5);l.position.set(-.5,.9,.5);s.add(l);const o=R.getClearAlpha();R.setClearColor(0x1c2c10,0);R.setRenderTarget(rt);R.clear();R.render(s,c);R.setRenderTarget(null);R.setClearAlpha(o);
  return new THREE.MeshBasicMaterial({map:rt.texture,alphaTest:.42,side:THREE.DoubleSide})});
 crownMat=new THREE.MeshLambertMaterial({color:'#fff'});
}
const segD=(x,y,l)=>{let m=1e9;for(let i=1;i<l.length;i++){const a=l[i-1],b=l[i],dx=b[0]-a[0],dy=b[1]-a[1],t=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1),0,1);m=Math.min(m,Math.hypot(a[0]+dx*t-x,a[1]+dy*t-y))}return m};
function pole(x,y,h,r,c){const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,8),lam(c));o.position.copy(w3(x,y,h/2));o.castShadow=true;root.add(o);return o}
function pinZoneColor(px,py){
 // 그린 중심 대비 핀 위치로 앞핀(연한 빨강) / 중핀(흰색) / 뒤핀(노랑) 판별
 let zone=1; // 0=앞, 1=중, 2=뒤
 try{
  const gp=(typeof GG!=='undefined'&&GG.hole&&GG.hole.gp&&GG.hole.gp.length>2)?GG.hole.gp:null;
  if(gp){
   let cx=0,cy=0;for(const p of gp){cx+=p[0];cy+=p[1]}cx/=gp.length;cy/=gp.length;
   const q=H.path.length>2?H.path[H.path.length-2]:H.path[0];
   const dx=cx-q[0],dy=cy-q[1],L=Math.hypot(dx,dy)||1,ux=dx/L,uy=dy/L;
   const proj=(px-cx)*ux+(py-cy)*uy;
   let maxR=0;for(const p of gp){maxR=Math.max(maxR,Math.abs((p[0]-cx)*ux+(p[1]-cy)*uy))}
   const rel=maxR>2?proj/maxR:0;
   zone=rel<-0.28?0:(rel>0.28?2:1);
  }
 }catch(e){}
 if(zone===0)return {bg:'#e86f6a',fg:'#ffffff',border:'#ffffff',name:'앞핀'};
 if(zone===2)return {bg:'#f6d55c',fg:'#163825',border:'#163825',name:'뒤핀'};
 return {bg:'#f7f9f5',fg:'#163825',border:'#1f5133',name:'중핀'};
}
function shortCourseName(){
 try{
  const raw=(typeof GG!=='undefined'&&typeof GG.courseName==='string'&&GG.courseName)?GG.courseName:(typeof currentHoleInfo==='function'?(currentHoleInfo().name||''):'')||(typeof GG!=='undefined'&&GG.course?String(GG.course):'');
  let s=raw.replace(/\(.*?\)/g,'').replace(/\s*(CC|GC|C\.C|G\.C|리조트|골프클럽|컨트리클럽).*$/i,'').trim();
  if(!s)s='GOLF';
  return s.length>6?s.slice(0,6):s;
 }catch(e){return 'GOLF'}
}
function mkFlag(x,y,h,c,s,isPin){
 const gF=new THREE.PlaneGeometry(s,s*.66,18,6);gF.translate(s/2,0,0.004);
 const gB=new THREE.PlaneGeometry(s,s*.66,18,6);gB.translate(s/2,0,-0.004);
 // 뒷면 텍스처 좌우 반전 (폴대 x=0 고정, 글씨 거울 반전 방지)
 const uvB=gB.attributes.uv;
 for(let i=0;i<uvB.count;i++)uvB.setX(i,1-uvB.getX(i));
 uvB.needsUpdate=true;
 let matF,matB;
 if(isPin){
  const pz=pinZoneColor(x,y);
  const cName=shortCourseName();
  const hNum=(typeof GG!=='undefined'&&Number.isFinite(GG.holeIdx))?(GG.holeIdx+1):'';
  const fTex=canvasTex(256,168,(fg,fw,fh)=>{
   fg.fillStyle=pz.bg;fg.fillRect(0,0,fw,fh);
   fg.strokeStyle=pz.border;fg.lineWidth=8;fg.strokeRect(10,10,fw-20,fh-20);
   fg.fillStyle=pz.fg;fg.textAlign='center';fg.textBaseline='middle';
   fg.font='900 40px "Noto Sans KR",sans-serif';
   fg.fillText(cName,fw/2,hNum?fh*0.44:fh*0.52);
   if(hNum){fg.font='800 30px "Noto Sans KR",sans-serif';fg.fillText('HOLE '+hNum,fw/2,fh*0.74)}
  },false);
  fTex.colorSpace=THREE.SRGBColorSpace;
  matF=lam('#ffffff',{map:fTex,side:THREE.FrontSide});
  matB=lam('#ffffff',{map:fTex,side:THREE.BackSide});
 }else{
  matF=lam(c,{side:THREE.FrontSide});
  matB=lam(c,{side:THREE.BackSide});
 }
 const f=new THREE.Group();
 const mF=new THREE.Mesh(gF,matF),mB=new THREE.Mesh(gB,matB);
 mF.castShadow=mB.castShadow=!isLite();
 f.add(mF,mB);
 f.position.copy(w3(x,y,h-s*.34));
 f.userData.mF=mF;f.userData.mB=mB;
 f.userData.bF=gF.attributes.position.array.slice();
 f.userData.bB=gB.attributes.position.array.slice();
 f.userData.len=s;
 // 핀 깃발 부드러운 바닥 그림자(폴대 + 흔들리는 깃발 그림자)
 const shG=new THREE.PlaneGeometry(s*2.0,0.24);
 shG.rotateX(-Math.PI/2);shG.translate(s*1.0,0,0);
 const sh=new THREE.Mesh(shG,new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:0.22,depthWrite:false}));
 sh.position.copy(w3(x,y,0.03));sh.rotation.y=-0.62;
 root.add(sh);f.userData.sh=sh;
 root.add(f);return f
}
function wave(f,t){
 if(!f)return;
 const w=(typeof GG!=='undefined'&&GG&&GG.wind)?GG.wind:null;
 // GG.wind 는 배열 [wx, wy] (또는 객체 {x,y}) — 둘 다 지원!
 const wx=Array.isArray(w)?(+w[0]||0):(w?(+w.x||0):2.4);
 const wy=Array.isArray(w)?(+w[1]||0):(w?(+w.y||0):0.9);
 const spd=Math.min(12,Math.hypot(wx,wy));
 const wN=clamp(spd/6.0,0,1); // 0=무풍 ~ 1=강풍
 const freq=6.8+wN*9.5;
 const amp=0.20+wN*0.28; // 약한 바람에서도 살랑살랑 확실히 보이게!
 const sag=0.14*(1-wN*0.92);
 const gust=1+Math.sin(t*(2.4+wN*2.8))*0.30+Math.cos(t*(1.1+wN*1.3))*0.14;
 const L=f.userData.len||0.95;
 const applyWave=(mesh,base)=>{
  if(!mesh||!base)return;
  const p=mesh.geometry.attributes.position;
  for(let i=0;i<p.count;i++){
   const bx=base[i*3],by=base[i*3+1],bz=base[i*3+2],u=clamp(bx/L,0,1);
   const u2=u*u;
   const w1=Math.sin(u*6.8-t*freq)*amp*gust*u;
   const w2=Math.sin(u*13.5-t*freq*1.65+by*3.8)*amp*0.48*u;
   const curl=Math.sin(u*4.2-t*freq*0.75)*(0.08+wN*0.10)*u2;
   const lift=Math.cos(u*4.8-t*freq*0.92)*0.11*(0.55+wN*0.45)*u;
   p.setX(i,bx-curl*Math.abs(w1));
   p.setY(i,by-sag*u2+lift);
   p.setZ(i,bz+w1+w2);
  }
  p.needsUpdate=true;
  mesh.geometry.computeVertexNormals();
 };
 applyWave(f.userData.mF,f.userData.bF);
 applyWave(f.userData.mB,f.userData.bB);
 const targetAng=(spd>0.2)?Math.atan2(wy,wx):-0.42;
 const sway=Math.sin(t*(2.2+wN*2.2))*(0.22+wN*0.20);
 f.rotation.y=targetAng+sway;
 if(f.userData.sh){
  const sh=f.userData.sh;
  sh.material.opacity=0.19+wN*0.06;
  sh.scale.x=0.84+wN*0.44+Math.sin(t*freq)*0.11;
 }
}

/* 풍부한 홀 / v4 홀 → course3d 홀 모양 */
function center(P){let x=0,y=0;for(const p of P){x+=p[0];y+=p[1]}return [x/P.length,y/P.length]}
function teeMarksFromTb(h){const pin=h.hp||[0,100];const tb=(h.tb||[]).map(P=>center(P));if(tb.length>=4){tb.sort((a,b)=>Math.hypot(b[0]-pin[0],b[1]-pin[1])-Math.hypot(a[0]-pin[0],a[1]-pin[1]));return tb.slice(0,4)}
 return [[0,0],[0,20],[0,40],[0,60]]}
function makeH3(h,rich,theme){
 const fallbackSeed=((Math.abs(Math.round((h.hp?h.hp[0]:0)*7+(h.hp?h.hp[1]:0)*13))||17)%991)+3;
 if(rich&&Array.isArray(rich.features)&&rich.features.length){
  const own=(h.c&&h.c.length>1)?h.c:[(rich.path&&rich.path[0])||[0,0],(rich.path&&rich.path[rich.path.length-1])||rich.pin||[0,100]];
  const lines=(Array.isArray(rich.lines)&&rich.lines.length)?rich.lines:[own];
  const path=(Array.isArray(rich.path)&&rich.path.length>1)?rich.path:[own[0],own[own.length-1]];
  const tm=(Array.isArray(rich.teeMarks)&&rich.teeMarks.length>=4)?rich.teeMarks.slice(0,4):teeMarksFromTb(h);
  return {bounds:(Array.isArray(rich.bounds)&&rich.bounds.length)?rich.bounds:((h.ip&&h.ip[0])||[]),features:rich.features,elev:rich.elev||h.elev||[1.5,1.5],seed:rich.seed||fallbackSeed,pin:rich.pin||h.hp||[0,100],lines,path,teeMarks:tm,theme:theme||'forest',par:rich.par||h.par||4};
 }
 const feats=[];const push=(t,arr)=>{if(Array.isArray(arr))arr.forEach(p=>{if(p&&p.length>=3)feats.push({type:t,poly:p})})};
 push('fairway',h.fw);push('green',h.gp);push('bunker',h.bp);push('water',h.l);push('tee',h.tb);push('path',h.cp);
 const bounds=(h.ip&&h.ip[0])?h.ip[0]:[];
 if(bounds.length>=3)feats.push({type:'semirough',poly:bounds});
 const own=(h.c&&h.c.length>1)?h.c:[[0,0],[0,100]];
 return {bounds,features:feats,elev:h.elev||[1.5,1.5],seed:fallbackSeed,pin:h.hp||[own[own.length-1][0],own[own.length-1][1]],lines:[own],path:[own[0],own[own.length-1]],teeMarks:teeMarksFromTb(h),theme:theme||'forest',par:h.par||4};
}

function buildH3(H3){
 if(root){scene.remove(root);root.traverse(o=>{try{if(o.geometry&&o.geometry!==cross&&(!TG||!TG.includes(o.geometry)))o.geometry.dispose();if(o.isInstancedMesh)o.dispose()}catch(e){}})}
 if(G){try{G.t1.dispose();G.t2.dispose();G.nt.dispose()}catch(e){}}
 root=new THREE.Group();scene.add(root);H=H3;flag=ipFlag=null;grassI=null;crownI=null;grp=root;G=null;
 const lite=isLite(),forest=H.theme==='forest';
 hills(forest,H.seed);
 sky.userData.sea.material=forest?farGround:waterMat;sky.userData.sea.position.y=forest?.1:-1.4;
 G=bake(H);
 tu.m1.value=G.t1;tu.m2.value=G.t2;tu.nm.value=G.nt;tu.bb.value.set(G.x0,G.y0,G.x1-G.x0,G.y1-G.y0);
 const a=H.path[0],b=H.path[1]||H.path[0],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;tu.dir.value.set((b[0]-a[0])/l,(b[1]-a[1])/l);
 /* 지형 메시 */
 const st=lite?2.8:1.6,nx=Math.ceil((G.w-1)/st),ny=Math.ceil((G.hh-1)/st),P=new Float32Array((nx+1)*(ny+1)*3),I=new Uint32Array(nx*ny*6);let k=0;
 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){const x=G.x0+(G.w-1)*i/nx,y=G.y0+(G.hh-1)*j/ny;P[k++]=x;P[k++]=at(x,y);P[k++]=-y}k=0;
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const q=j*(nx+1)+i;I[k++]=q;I[k++]=q+1;I[k++]=q+nx+1;I[k++]=q+1;I[k++]=q+nx+2;I[k++]=q+nx+1}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(P.length).map((_,i)=>i%3===1?1:0),3));g.setIndex(new THREE.BufferAttribute(I,1));const T=new THREE.Mesh(g,terr);T.receiveShadow=true;root.add(T);
 /* 바깥 땅 */
 const X0=G.x0,X1=G.x0+G.w-1,Y0=G.y0,Y1=G.y0+G.hh-1,F=1000,cx=(X0+X1)/2,cy=(Y0+Y1)/2;[[cx-F,X0,cy-F,cy+F],[X1,cx+F,cy-F,cy+F],[X0,X1,cy-F,Y0],[X0,X1,Y1,cy+F]].forEach(([p,q,r,s])=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(q-p,s-r),lite?outerMat:terr);m.rotation.x=-Math.PI/2;m.position.set((p+q)/2,.3,-(r+s)/2);root.add(m)});
 sky.userData.sea.position.x=cx;sky.userData.sea.position.z=-cy;sky.userData.hills.position.set(cx,0,-cy);hcX=cx;hcY=cy;
 const wa=new THREE.Mesh(new THREE.PlaneGeometry(X1-X0,Y1-Y0),waterMat);wa.rotation.x=-Math.PI/2;wa.position.set(cx,WATER,-cy);root.add(wa);
 /* 숲 */
 const r=rnd(H.seed*97+3),own=(H.lines&&H.lines[0]&&H.lines[0].length>1)?H.lines[0]:H.path,oth=(H.lines||[]).slice(1),fo=forest,near3=[[],[]],far3=[[],[]];
 const NEAR_CAP=fo?(lite?26:75):(lite?4:12),NEAR_TARGET=fo?(lite?420:1200):(lite?38:85),RING=fo?(lite?70:220):(lite?8:28);
 const bx0=Math.min(...own.map(p=>p[0]))-190,bx1=Math.max(...own.map(p=>p[0]))+190,by0=Math.min(...own.map(p=>p[1]))-90,by1=Math.max(...own.map(p=>p[1]))+230;let nt=0;
 for(let i=0;i<9000&&nt<NEAR_TARGET;i++){const x=mix(bx0,bx1,r()),y=mix(by0,by1,r()),n=noise(x*.022+H.seed,y*.022);const d=segD(x,y,own),lim=31+n*13;if(d<lim||(d>70&&n<.3))continue;if(H.teeMarks.some(t=>Math.hypot(t[0]-x,t[1]-y)<17))continue;let ok=true;for(const l2 of oth)if(segD(x,y,l2)<24+n*8){ok=false;break}
  if(!ok||mkT('water',x,y)>.05||mkT('green',x,y)>.02||mkT('bunker',x,y)>.05||mkT('path',x,y)>.05||mkT('fairway',x,y)>.05)continue;if(Math.hypot(x-H.pin[0],y-H.pin[1])<29)continue;const kk=noise(x*.013+9,y*.013+H.seed)+r()*.3>.62?1:0,h=(kk?8:7)+r()*6,o={x,y,h,w:h*(kk?.92:1.05),r:r()*6.28,z:inB(x,y)?at(x,y)-.1:.25};nt++;(d<lim+17&&near3[kk].length<NEAR_CAP?near3:far3)[kk].push(o)}
 for(let i=0;i<RING;i++){const ang=r()*6.283,q=330+r()*560,x=cx+Math.cos(ang)*q,y=cy+Math.sin(ang)*q*1.1;if(segD(x,y,own)<190||oth.some(l2=>segD(x,y,l2)<26))continue;const kk=r()<.45?1:0,h=9+r()*7;far3[kk].push({x,y,h,w:h*1.1,r:r()*6.28,z:.2})}
 [0,1].forEach(kk=>{if(near3[kk].length)root.add(inst(TG[kk],treeMat,near3[kk],!lite));if(far3[kk].length)root.add(inst(cross,IMP[kk],far3[kk]))});
 /* 위에서 볼 때만 보이는 둥근 나무 윗부분 */
 const crown=new THREE.IcosahedronGeometry(1,1);{const p=crown.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),d=.8+.45*noise(x*2.7+5,z*2.7+y);p.setXYZ(i,x*d,y*d,z*d)}crown.computeVertexNormals()}
 const crownList=[...far3[0],...far3[1]].filter(o=>inB(o.x,o.y)||segD(o.x,o.y,own)<230).map(o=>({x:o.x,y:o.y,z:o.z+o.h*.6,w:o.h*.36,h:o.h*.36,r:o.r,c:[.05+hash(o.x,o.y)*.035,.10+hash(o.y,o.x)*.05,.03]}));
 if(crownList.length){crownI=inst(crown,crownMat,crownList);crownI.visible=false;root.add(crownI)}else crown.geometry.dispose();
 /* 핀, 컵, OK 동그라미, 그린 격자, IP 깃발, 티마커, 해저드 말뚝 */
 const[px,py]=H.pin;pole(px,py,2.35,.019,'#f5f5f0');flag=mkFlag(px,py,2.35,'#f7f9f5',.96,true);
 buildCupOk(px,py);
 buildGreenGrid();
 ipFlag=null;if(H.path.length>2){const[x,y]=H.path[1];pole(x,y,2.6,.03,'#fff');ipFlag=mkFlag(x,y,2.6,'#1f5fd0',.95)}
 // 티박스: 실제 공(현재 티) 위치에 딱 맞춰 배치 + 코스별 4종 시그니처 스타일
 const qAim=H.path.length>2?H.path[1]:H.pin;
 const b0=(typeof GG!=='undefined'&&GG.ball)?GG.ball:null;
 const isTeeShot=(typeof GG==='undefined')||((GG.strokes|0)===0);
 const tx0=(isTeeShot&&b0&&Number.isFinite(b0.x))?b0.x:0;
 const ty0=(isTeeShot&&b0&&Number.isFinite(b0.y))?b0.y:0;
 const td0=Math.hypot(qAim[0]-tx0,qAim[1]-ty0)||1,tux=(qAim[0]-tx0)/td0,tuy=(qAim[1]-ty0)/td0,tang=Math.atan2(tux,tuy);
 const teeGrp=new THREE.Group();
 const teeY=at(tx0,ty0);
 teeGrp.position.set(tx0,teeY,-ty0);
 teeGrp.rotation.y=-tang;
 const cKey=(typeof currentHoleInfo==='function'?currentHoleInfo().key:'');
 let kHash=0;for(let hi=0;hi<cKey.length;hi++)kHash=(kHash*31+cKey.charCodeAt(hi))|0;
 const tStyle=isLinksKey(cKey)?'links':['wood','stone','modern'][Math.abs(kHash)%3];
 const pal=tStyle==='stone'?{pad1:'#347338',pad2:'#3d8241',rail:'#5a5e63',dark:'#33363b',sign:'#1c2529',trim:'#d7b96b',hasPad:true,hasBench:true,bench:'#4e5257',rh:0.22}
  :tStyle==='modern'?{pad1:'#3b8540',pad2:'#459449',rail:'#dce3e8',dark:'#526068',sign:'#183329',trim:'#f5f7f8',hasPad:true,hasBench:true,bench:'#cbd3d8',rh:0.17}
  :tStyle==='links'?{pad1:'#4f9144',pad2:'#46843c',rail:'#a89f8d',dark:'#6e6758',sign:'#1e362c',trim:'#e2d6b5',hasPad:true,hasBench:true,bench:'#8f8572',rh:0.08}
  :{pad1:'#3d7e36',pad2:'#458b3d',rail:'#6b472b',dark:'#4a2f1b',sign:'#163825',trim:'#d4b262',hasPad:true,hasBench:true,bench:'#6b472b',rh:0.17};
 const woodMat=lam(pal.rail),darkWood=lam(pal.dark),metalMat=lam('#cfd6dc'),signGreen=lam(pal.sign);
 if(pal.hasPad){
  const padTex=canvasTex(256,256,(pg,pw,ph)=>{
   for(let si=0;si<8;si++){pg.fillStyle=si%2?pal.pad1:pal.pad2;pg.fillRect(si*32,0,32,ph);}
   pg.strokeStyle='rgba(255,255,255,.16)';pg.lineWidth=3;pg.strokeRect(10,10,pw-20,ph-20);
  },false);
  padTex.colorSpace=THREE.SRGBColorSpace;
  const pad=new THREE.Mesh(new THREE.BoxGeometry(5.6,0.12,7.2),lam('#ffffff',{map:padTex}));
  pad.position.set(0,0.02,-0.6);pad.receiveShadow=true;teeGrp.add(pad);
  const rh=pal.rh;
  const rL=new THREE.Mesh(new THREE.BoxGeometry(0.18,rh,7.4),woodMat);rL.position.set(-2.86,0.05,-0.6);rL.castShadow=!lite;teeGrp.add(rL);
  const rR=new THREE.Mesh(new THREE.BoxGeometry(0.18,rh,7.4),woodMat);rR.position.set(2.86,0.05,-0.6);rR.castShadow=!lite;teeGrp.add(rR);
  const rB=new THREE.Mesh(new THREE.BoxGeometry(5.9,rh,0.18),woodMat);rB.position.set(0,0.05,3.05);rB.castShadow=!lite;teeGrp.add(rB);
 }
 // 오른쪽 뒤 홀 안내 표지판 (Hole / Par)
 const infoH=typeof GG!=='undefined'&&GG.hole?GG.hole:null;
 const hNum=(typeof GG!=='undefined'&&(GG.holeIdx|0)+1)||1;
 const hPar=(H&&H.par)||(infoH&&infoH.par)||4;
 const hLen=Math.round((infoH&&infoH.len)||td0);
 const sTex=canvasTex(256,160,(sg,sw,sh)=>{
  sg.fillStyle=pal.sign;sg.fillRect(0,0,sw,sh);
  sg.strokeStyle=pal.trim;sg.lineWidth=8;sg.strokeRect(8,8,sw-16,sh-16);
  sg.fillStyle='#f6e7be';sg.font='900 42px sans-serif';sg.textAlign='center';sg.fillText(`HOLE ${hNum}`,sw/2,64);
  sg.fillStyle='#ffffff';sg.font='700 32px sans-serif';sg.fillText(`PAR ${hPar} · ${hLen}m`,sw/2,118);
 },false);
 sTex.colorSpace=THREE.SRGBColorSpace;
 const postL=new THREE.Mesh(new THREE.CylinderGeometry(0.055,0.065,1.3,8),darkWood);postL.position.set(3.45,0.65,-1.05);postL.castShadow=!lite;teeGrp.add(postL);
 const postR=new THREE.Mesh(new THREE.CylinderGeometry(0.055,0.065,1.3,8),darkWood);postR.position.set(4.35,0.65,-1.05);postR.castShadow=!lite;teeGrp.add(postR);
 const board=new THREE.Mesh(new THREE.BoxGeometry(1.18,0.74,0.08),[darkWood,darkWood,darkWood,darkWood,lam('#fff',{map:sTex}),signGreen]);
 board.position.set(3.9,1.20,-1.05);board.rotation.y=-0.38;board.castShadow=!lite;teeGrp.add(board);
 if(pal.hasBench){
  const bm2=lam(pal.bench);
  const bSeat=new THREE.Mesh(new THREE.BoxGeometry(1.85,0.09,0.52),bm2);bSeat.position.set(-3.9,0.46,0.9);bSeat.rotation.y=0.35;bSeat.castShadow=!lite;teeGrp.add(bSeat);
  const bBack=new THREE.Mesh(new THREE.BoxGeometry(1.85,0.34,0.07),bm2);bBack.position.set(-4.0,0.80,1.12);bBack.rotation.y=0.35;bBack.castShadow=!lite;teeGrp.add(bBack);
  [-0.7,0.7].forEach(bx=>{const leg=new THREE.Mesh(new THREE.BoxGeometry(0.09,0.46,0.46),darkWood);leg.position.set(-3.9+bx*Math.cos(0.35),0.23,0.9-bx*Math.sin(0.35));leg.rotation.y=0.35;teeGrp.add(leg);});
 }
 const bwPole=new THREE.Mesh(new THREE.CylinderGeometry(0.04,0.045,1.0,8),metalMat);bwPole.position.set(3.5,0.50,1.35);teeGrp.add(bwPole);
 const bwHead=new THREE.Mesh(new THREE.BoxGeometry(0.24,0.28,0.2),lam(tStyle==='stone'?'#2d3538':'#21553a'));bwHead.position.set(3.5,1.06,1.35);bwHead.castShadow=!lite;teeGrp.add(bwHead);
 // 현재 플레이 중인 티 색상에 맞춘 크고 선명한 원형(볼) 티마커 (화이트=하얀 알!)
 let actTee='white';
 try{
  const sx=(typeof localStorage!=='undefined'&&localStorage.getItem('swg_sex'))||'male';
  if(sx.includes('female'))actTee='red';
  else{
   const lv=String((typeof localStorage!=='undefined'&&localStorage.getItem('swg_teeLv'))||'white').replace(/"/g,'');
   actTee=lv==='back'?'black':lv==='blue'?'blue':'white';
  }
 }catch(_){}
 const mCol=lam(COL[actTee]||'#ffffff');
 const mRim=lam(actTee==='white'?'#25382c':'#f4f4ef');
 const bigBall=new THREE.SphereGeometry(0.28,22,18),bigPed=new THREE.CylinderGeometry(0.14,0.20,0.18,16);
 [-2.15,2.15].forEach(mx=>{
  const pd=new THREE.Mesh(bigPed,mRim);pd.position.set(mx,0.09,-0.25);pd.castShadow=!lite;teeGrp.add(pd);
  const bl=new THREE.Mesh(bigBall,mCol);bl.position.set(mx,0.34,-0.25);bl.castShadow=!lite;teeGrp.add(bl);
 });
 root.add(teeGrp);
 const sk=[];H.features.filter(f=>f.type==='water').forEach(f=>{let acc=0;const p=f.poly;for(let i=0;i<p.length;i++){const u=p[i],v=p[(i+1)%p.length];acc+=Math.hypot(v[0]-u[0],v[1]-u[1]);if(acc>26){acc=0;for(let a2=0;a2<8;a2++){const x=u[0]+Math.cos(a2*.785)*3.4,y=u[1]+Math.sin(a2*.785)*3.4;if(mkT('semirough',x,y)>.6&&mkT('water',x,y)<.05&&mkT('green',x,y)<.05){sk.push({x,y,w:1,h:1});break}}}}});
 if(sk.length){const sg=new THREE.CylinderGeometry(.035,.035,.8,6);sg.translate(0,.4,0);root.add(inst(sg,lam('#d92a20'),sk,!lite))}
 grassI=new THREE.InstancedMesh(cross,MAT.grass,lite?900:4200);grassI.frustumCulled=false;grassI.count=0;root.add(grassI);grassC.x=1e9;grassC.y=0;
 flyCurve=null;sp.x=1e9;R.shadowMap.needsUpdate=true;
}

/* 카메라 주변 풀 */
function nearGrass(){
 const ry=root?root.position.y:0,x=cam3.position.x,y=-cam3.position.z;if(!G||cam3.position.y-ry-at(x,y)>9){if(grassI)grassI.visible=false;return}grassI.visible=true;if(Math.hypot(grassC.x-x,grassC.y-y)<5)return;grassC.x=x;grassC.y=y;const cs=.55,Rr=21;let k=0,max=grassI.instanceMatrix.count;const t=new THREE.Matrix4(),q=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0),p=new THREE.Vector3(),s=new THREE.Vector3(),c=new THREE.Color();
 for(let j=Math.floor((y-Rr)/cs);j<(y+Rr)/cs;j++)for(let i=Math.floor((x-Rr)/cs);i<(x+Rr)/cs;i++){const a=hash(i,j),b=hash(j+7,i),X=(i+a)*cs,Y=(j+b)*cs,d=Math.hypot(X-x,Y-y);if(d>Rr||d<1.2||k>=max)continue;if(mkT('fairway',X,Y)>.42||mkT('green',X,Y)>.12||mkT('bunker',X,Y)>.3||mkT('path',X,Y)>.3||mkT('tee',X,Y)>.25)continue;const se=mkT('semirough',X,Y)>.35;if(se&&d>11)continue;const h=(se?.055:.26)*(.7+a*.6)*(1-ss(Rr*.6,Rr,d)*.8);if(at(X,Y)<WATER)continue;q.setFromAxisAngle(up,b*3.14);t.compose(p.set(X,at(X,Y)-.01,-Y),q,s.set(se?.3:.7,h,se?.3:.7));grassI.setMatrixAt(k,t);const v=.75+a*.4;grassI.setColorAt(k++,se?c.setRGB(.66*v,1.05*v,.5*v):c.setRGB(.86*v,.82*v,.6*v))}
 grassI.count=k;grassI.instanceMatrix.needsUpdate=true;if(grassI.instanceColor)grassI.instanceColor.needsUpdate=true}

/* ---------- 카메라 ---------- */
function applyGameCamera(){
 const cam=GG.cam||{x:0,y:-6,h:2.4,a:0},F=GG.F||800,W=GG.W||innerWidth,Hh=GG.Hh||innerHeight,hor=GG.hor||Hh*.36,n=.3,far=6000;
 cam3.rotation.order='YXZ';cam3.position.set(cam.x,cam.h,-cam.y);cam3.rotation.set(0,-(cam.a||0),0);
 cam3.projectionMatrix.makePerspective(-W/2/F*n,W/2/F*n,hor/F*n,-(Hh-hor)/F*n,n,far);
 cam3.projectionMatrixInverse.copy(cam3.projectionMatrix).invert();
}
function ensureCurve(){
 if(flyCurve)return;const c=(GG.hole&&GG.hole.c&&GG.hole.c.length>2)?GG.hole.c:(H.path&&H.path.length>2?H.path:H.lines[0]);
 const pts=c.map(p=>new THREE.Vector3(p[0],0,-p[1]));
 flyCurve=new THREE.CatmullRomCurve3(pts,false,'centripetal');
}
function setStdCamera(){cam3.up.set(0,1,0);cam3.fov=50;cam3.aspect=(GG.W||innerWidth)/(GG.Hh||innerHeight);cam3.near=.25;cam3.far=8000}
function applyOverrideCamera(t,dt){
 const W=GG.W||innerWidth,Hh=GG.Hh||innerHeight,dy=root?root.position.y:0,mode=G3D.view;
 if(mode==='top'){
  let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;(H.bounds||[]).forEach(([x,y])=>{x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)});
  if(x1<x0){x0=-60;x1=60;y0=-30;y1=430}
  const cx=(x0+x1)/2,cy=(y0+y1)/2,tn=Math.tan(48*Math.PI/360);
  const spanX=(x1-x0)*1.16+24,spanY=(y1-y0)*1.07+24;
  const dist=Math.max(spanY/2/tn,spanX/2/(tn*(W/Hh)))*1.02;
  const gh=at(cx,cy)+dy;
  cam3.fov=48;cam3.aspect=W/Hh;cam3.near=1;cam3.far=Math.max(8000,dist*4);cam3.up.set(0,0,-1);
  cam3.position.set(cx,gh+dist,-cy);cam3.lookAt(cx,gh,-cy);cam3.updateProjectionMatrix();
 }else if(mode==='green'){
  setStdCamera();const p=H.pin,path=H.path,q=(path.length>2?path[path.length-2]:path[0])||[p[0],p[1]-30];let yaw=Math.atan2(p[0]-q[0],p[1]-q[1]);if(!isFinite(yaw))yaw=0;
  const por=W<Hh,d=por?54:44,pit=.32,tgt=new THREE.Vector3(p[0],at(p[0],p[1])+dy+.3,-p[1]),c=Math.cos(pit);
  cam3.position.set(tgt.x-Math.sin(yaw)*c*d,tgt.y+Math.sin(pit)*d,tgt.z+Math.cos(yaw)*c*d);cam3.lookAt(tgt);cam3.updateProjectionMatrix();
 }else if(mode==='fly'){
  setStdCamera();ensureCurve();flyU=(flyU+dt/24)%1;const u=flyU,e=u*u*(3-2*u);
  const a=flyCurve.getPointAt(Math.min(.999,e*.94)),b=flyCurve.getPointAt(Math.min(1,e*.94+.06));
  const up=6+Math.sin(Math.PI*u)*22;cam3.position.set(a.x,at(a.x,-a.z)+dy+up,a.z);
  const v=new THREE.Vector3().subVectors(b,a).normalize();cam3.position.addScaledVector(v,-12);
  cam3.lookAt(new THREE.Vector3(b.x,at(b.x,-b.z)+dy+1.2,b.z));cam3.updateProjectionMatrix();
 }else{applyGameCamera()}
}
function shadow(focus){
 if(!sun||!sun.castShadow||isLite())return;
 const dx=focus.x-sp.x,dz=focus.z-sp.z;if(dx*dx+dz*dz<18*18&&Math.abs(focus.y-sp.y)<18)return;
 sp.x=focus.x;sp.y=focus.y;sp.z=focus.z;
 sun.target.position.set(focus.x,root?root.position.y:0,focus.z);sun.position.copy(sunDir).multiplyScalar(320).add(sun.target.position);sun.target.updateMatrixWorld();R.shadowMap.needsUpdate=true;
}

/* ---------- 매 프레임 ---------- */
G3D.render=function(t){
 if(!G3D.ready||!G3D.on||!G3D.hole||G3D.hole!==GG.hole||!H||!root)return false;
 const ms=+t||0,dt=lastT?Math.min(.05,Math.max(0,(ms-lastT)/1000)):0.016;lastT=ms;
 uT.value=ms/1000;
 const b=GG.ball||{x:0,y:0,z:0};
 if(Math.hypot(b.x-_lastGridBx,b.y-_lastGridBy)>0.45&&typeof GG.phase==='string'&&GG.phase==='aim')buildGreenGrid();
 const gy=(typeof GG.groundZ==='function')?GG.groundZ(b.x,b.y):0,ay=at(b.x,b.y);
 root.position.y=(isFinite(gy)&&isFinite(ay))?gy-ay:0;
 if(tu&&tu.uRy)tu.uRy.value=root.position.y;
 const ov=G3D.view!=='tee';
 if(ov)applyOverrideCamera(ms/1000,dt);else applyGameCamera();
 sky.position.copy(cam3.position);
 /* 3D 공은 오버레이 시점에서만(기본 시점은 게임의 2D 공이 프로젝션 그대로 겹친다) */
 if(ball3){ball3.visible=ov;if(ov){ball3.position.set(b.x,at(b.x,b.y)+root.position.y+.07,-b.y);ball3.scale.setScalar(G3D.view==='top'?4.2:(G3D.view==='green'?2.4:2.0))}}
 wave(flag,uT.value);wave(ipFlag,uT.value+1);
 if(crownI)crownI.visible=cam3.position.y>70&&cam3.position.y>.8*Math.hypot(cam3.position.x-hcX,cam3.position.z+hcY);
 nearGrass();
 if(ov){const f=G3D.view==='top'?new THREE.Vector3(cam3.position.x,root.position.y,cam3.position.z):(G3D.view==='green'?new THREE.Vector3(H.pin[0],root.position.y,-H.pin[1]):cam3.position.clone());shadow(f)}
 else{const a=(GG.cam&&GG.cam.a)||0;shadow(new THREE.Vector3(cam3.position.x+Math.sin(a)*70,root.position.y,cam3.position.z-Math.cos(a)*70))}
 const e=clamp(cam3.position.y-30,0,1500);scene.fog.near=260+e*2.2;scene.fog.far=2300+e*3;waterMat.uniforms.fr.value.set(scene.fog.near,scene.fog.far);
 R.render(scene,cam3);
 return true;
};

/* ---------- 품질·크기 ---------- */
G3D.resize=function(){
 if(!G3D.ready||!R)return;
 let d=1;try{d=(typeof GG.gfxDpr==='function')?GG.gfxDpr():1}catch(e){}
 d=clamp(+d||1,.35,1.75);if(isLite())d=Math.min(d,.6);
 R.setPixelRatio(d);R.setSize(innerWidth,innerHeight,false);
 const lite=isLite();if(sun)sun.castShadow=!lite;R.shadowMap.enabled=true;
 if(cam3){cam3.aspect=innerWidth/Math.max(1,innerHeight)}
};

/* ---------- 시점 버튼 ---------- */
function paintCamBar(){const bs=document.querySelectorAll('#camBar button[data-cam]');for(const b of bs)b.setAttribute('aria-pressed',String(b.dataset.cam===G3D.view))}
function bindCamBar(){const bar=document.getElementById('camBar');if(!bar)return;bar.addEventListener('click',e=>{const b=e.target.closest('button[data-cam]');if(!b)return;try{e.preventDefault();e.stopPropagation()}catch(_){}G3D.setView(b.dataset.cam)});paintCamBar()}
G3D.setView=function(v){v=(v==='top'||v==='green'||v==='fly')?v:'tee';G3D.view=v;G3D.override=v!=='tee';if(v==='fly')flyU=0;paintCamBar()};
G3D.pick=function(sx,sy){try{if(!cam3||!scene)return null;const ndc=new THREE.Vector2(sx/(GG.W||innerWidth)*2-1,-(sy/(GG.Hh||innerHeight)*2-1));const rc=new THREE.Raycaster();rc.setFromCamera(ndc,cam3);rc.far=8000;const hits=rc.intersectObjects(scene.children,true).slice(0,5);return hits.map(h=>({d:+h.distance.toFixed(1),p:h.point.toArray().map(v=>+v.toFixed(1)),t:h.object.type,g:h.object.geometry&&h.object.geometry.type,m:h.object.material&&h.object.material.type,c:h.object.material&&h.object.material.color&&h.object.material.color.getHexString(),im:!!h.object.isInstancedMesh,idx:h.instanceId}))}catch(e){return String(e)}};
G3D.dbg=function(){try{const gl=R&&R.getContext?R.getContext():null;let rn='';try{const ex=gl&&gl.getExtension('WEBGL_debug_renderer_info');rn=ex?gl.getParameter(ex.UNMASKED_RENDERER_WEBGL):(gl?gl.getParameter(gl.RENDERER):'')}catch(_){}const proj=[[0,0,0],[0,0,-50],[0,-2,-100],[0,6,-100],[0,0,-427],[0,0,-1000]].map(p=>{const v=new THREE.Vector3(p[0],p[1],p[2]).applyMatrix4(cam3.matrixWorldInverse).applyMatrix4(cam3.projectionMatrix);return [p.join(','),Math.round((v.x+1)/2*GG.W),Math.round((1-v.y)/2*GG.Hh)]});const sb=scene.children.filter(o=>o!==root).map(o=>{try{const b=new THREE.Box3().setFromObject(o);return [o.type,(o.geometry&&o.geometry.type)||'',Math.round(b.min.x),Math.round(b.max.x),Math.round(b.min.y),Math.round(b.max.y),Math.round(b.min.z),Math.round(b.max.z)]}catch(_){return [o.type]}});return {soft:SOFT,lite:isLite(),rn,rw:(cam3.rotation&&[+cam3.rotation.x.toFixed(3),+cam3.rotation.y.toFixed(3)]),proj,sceneBoxes:sb,atBall:at(GG.ball.x,GG.ball.y),rootY:root&&root.position.y,cam:cam3?cam3.position.toArray().map(Math.round):null,boxes:root?root.children.map(o=>{try{const b=new THREE.Box3().setFromObject(o);return [o.type,(o.geometry&&o.geometry.type)||'',o.material===terr?'terr':'',Math.round(b.min.x),Math.round(b.max.x),Math.round(b.min.y),Math.round(b.max.y),Math.round(b.min.z),Math.round(b.max.z)]}catch(_){return [o.type]}}):[]}}catch(e){return {err:String(e)}}};

/* ---------- 홀 만들기 ---------- */
/* 홈 화면에서도 새 3D 엔진 배경을 보여 준다(2D 폴백 대신). 게임이 홈으로 돌아오면 현재 홀을 다시 그린다. */
function checkHome3D(){
 try{
  if(!G3D.ready||G3D.view!=='tee')return;
  if(typeof GG.phase==='string'&&GG.phase==='home'){
   const h=GG.hole;if(h&&h.jp&&building!==h&&(G3D.hole!==h||!G3D.on))G3D.build(h);
  }
 }catch(e){}
}
function pickRich(d,off,idx,h){
 if(!d||!Array.isArray(d.holes))return null;
 const hp=(h&&h.hp)||[0,0],par=h&&h.par;
 let rh=d.holes[off+idx]||null;
 const ok=x=>x&&Math.hypot((x.pin?x.pin[0]:0)-hp[0],(x.pin?x.pin[1]:0)-hp[1])<8&&(!par||x.par===par);
 if(ok(rh))return rh;
 for(let o=off;o<off+9&&o<d.holes.length;o++)if(ok(d.holes[o]))return d.holes[o];
 for(let o=0;o<d.holes.length;o++)if(ok(d.holes[o]))return d.holes[o];
 return null;
}
G3D.updateCupOk=function(){
 if(!root||!H)return;
 const[px,py]=H.pin;buildCupOk(px,py);
};
G3D.updateGreenGrid=function(){
 if(!root||!H)return;
 buildGreenGrid();
};
let cupOkGrp=null,gridGrp=null;
function gCfg(){
 let okD=1,showOk=true,cScale=1.6,showGrid=true;
 const rd=k=>{try{const v=localStorage.getItem('swg_'+k);if(v!=null)return JSON.parse(v);const v2=localStorage.getItem(k);return v2!=null?JSON.parse(v2):null}catch(e){return localStorage.getItem('swg_'+k)??localStorage.getItem(k)}};
 try{
  const o=parseFloat(rd('okDist'));if([0.5,1,1.5,2].includes(o))okD=o;
  const s=rd('showOkRing');if(s===0||s==='0'||s===false||s==='false')showOk=false;
  const cs=parseFloat(rd('cupScale'));if(cs>=0.8&&cs<=3)cScale=cs;
  const sg=rd('showGreenGrid');if(sg===0||sg==='0'||sg===false||sg==='false')showGrid=false;
 }catch(e){}
 return{okD,showOk,cScale,showGrid};
}
function buildCupOk(px,py){
 if(cupOkGrp){root.remove(cupOkGrp);cupOkGrp.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose()});cupOkGrp=null}
 const cfg=gCfg(),grp=new THREE.Group();
 // 1) 홀컵 (흰색 라이너 링 + 깊은 검은 구멍)
 const rHole=0.075*cfg.cScale,rRim=rHole*1.28;
 const rim=new THREE.Mesh(new THREE.CircleGeometry(rRim,32),new THREE.MeshBasicMaterial({color:'#f7f7f2',side:THREE.DoubleSide,depthWrite:false}));
 rim.rotation.x=-Math.PI/2;rim.position.copy(w3(px,py,.022));rim.renderOrder=4;grp.add(rim);
 const holeM=new THREE.Mesh(new THREE.CircleGeometry(rHole,32),new THREE.MeshBasicMaterial({color:'#050805',side:THREE.DoubleSide,depthWrite:false}));
 holeM.rotation.x=-Math.PI/2;holeM.position.copy(w3(px,py,.026));holeM.renderOrder=5;grp.add(holeM);
 // 2) OK(컨시드) 동그라미 (지형 경사면 밀착 64각 리본 + 은은한 내부 채움)
 if(cfg.showOk&&cfg.okD>0.1){
  const N=64,r=cfg.okD,lw=Math.max(.045,r*.038),vp=[],vi=[],fp=[px,at(px,py)+.028,-py],fi=[];
  for(let i=0;i<N;i++){
   const a=i/N*Math.PI*2,ca=Math.cos(a),sa=Math.sin(a);
   const x1=px+ca*(r-lw),y1=py+sa*(r-lw),x2=px+ca*(r+lw),y2=py+sa*(r+lw);
   vp.push(x1,at(x1,y1)+.038,-y1,x2,at(x2,y2)+.038,-y2);
   const b=i*2,nb=((i+1)%N)*2;vi.push(b,b+1,nb,b+1,nb+1,nb);
   fp.push(px+ca*(r-lw),at(px+ca*(r-lw),py+sa*(r-lw))+.026,-(py+sa*(r-lw)));
   fi.push(0,i+1,((i+1)%N)+1);
  }
  const rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.Float32BufferAttribute(vp,3));rg.setIndex(vi);
  const rm=new THREE.Mesh(rg,new THREE.MeshBasicMaterial({color:'#ffe45e',transparent:true,opacity:.92,side:THREE.DoubleSide,depthWrite:false}));
  rm.renderOrder=6;grp.add(rm);
  const fg=new THREE.BufferGeometry();fg.setAttribute('position',new THREE.Float32BufferAttribute(fp,3));fg.setIndex(fi);
  const fm=new THREE.Mesh(fg,new THREE.MeshBasicMaterial({color:'#ffe45e',transparent:true,opacity:.14,side:THREE.DoubleSide,depthWrite:false}));
  fm.renderOrder=3;grp.add(fm);
 }
 cupOkGrp=grp;root.add(grp);
}
let _lastGridBx=1e9,_lastGridBy=1e9;
function buildGreenGrid(){
 if(gridGrp){root.remove(gridGrp);gridGrp.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose()});gridGrp=null}
 const cfg=gCfg();if(!cfg.showGrid)return;
 const gfs=H.features.filter(f=>f.type==='green'&&f.poly&&f.poly.length>=3);if(!gfs.length)return;
 const inPoly=(x,y,p)=>{let ok=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const xi=p[i][0],yi=p[i][1],xj=p[j][0],yj=p[j][1];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi||1e-9)+xi)ok=!ok}return ok};
 // 내 공 중앙 → 핀 정면 기준 회전 정렬 (중앙선이 항상 공-핀을 관통!)
 const b=(typeof GG!=='undefined'&&GG&&GG.ball)?GG.ball:null;
 const ox=(b&&Number.isFinite(b.x))?b.x:H.pin[0],oy=(b&&Number.isFinite(b.y))?b.y:H.pin[1];
 _lastGridBx=ox;_lastGridBy=oy;
 const fdx=H.pin[0]-ox,fdy=H.pin[1]-oy,fdL=Math.hypot(fdx,fdy);
 const ux=fdL>0.3?fdx/fdL:0,uy=fdL>0.3?fdy/fdL:1;
 const rx=uy,ry=-ux;
 const vp=[],vi=[],step=2.0,sub=1.0,hw=.008;
 const addSeg=(x1,y1,x2,y2,dx,dy)=>{
  const z1=at(x1,y1)+.026,z2=at(x2,y2)+.026,bi=vp.length/3;
  vp.push(x1+dx,z1,-(y1+dy),x1-dx,z1,-(y1-dy),x2+dx,z2,-(y2+dy),x2-dx,z2,-(y2-dy));
  vi.push(bi,bi+1,bi+2,bi+1,bi+3,bi+2);
 };
 for(const f of gfs){
  let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;
  for(const p of f.poly){
   const dx=p[0]-ox,dy=p[1]-oy;
   const u=dx*ux+dy*uy,v=dx*rx+dy*ry;
   if(u<u0)u0=u;if(u>u1)u1=u;if(v<v0)v0=v;if(v>v1)v1=v;
  }
  u0=Math.floor(u0/step)*step;u1=Math.ceil(u1/step)*step;
  v0=Math.floor(v0/step)*step;v1=Math.ceil(v1/step)*step;
  // 가로선 (u 고정, v 방향)
  for(let u=u0;u<=u1;u+=step){
   let prev=false,px=0,py=0;
   for(let v=v0;v<=v1;v+=sub){
    const wx=ox+u*ux+v*rx,wy=oy+u*uy+v*ry;
    const inside=inPoly(wx,wy,f.poly);
    if(inside&&prev)addSeg(px,py,wx,wy,ux*hw,uy*hw);
    prev=inside;px=wx;py=wy;
   }
  }
  // 세로선 (v 고정, v=0이 항상 내 공→핀 중앙!)
  for(let v=v0;v<=v1;v+=step){
   let prev=false,px=0,py=0;
   for(let u=u0;u<=u1;u+=sub){
    const wx=ox+u*ux+v*rx,wy=oy+u*uy+v*ry;
    const inside=inPoly(wx,wy,f.poly);
    if(inside&&prev)addSeg(px,py,wx,wy,rx*hw,ry*hw);
    prev=inside;px=wx;py=wy;
   }
  }
 }
 if(!vp.length)return;
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(vp,3));geo.setIndex(vi);
 const mat=new THREE.MeshBasicMaterial({color:'#f2f7f2',transparent:true,opacity:.16,side:THREE.DoubleSide,depthWrite:false});
 const mesh=new THREE.Mesh(geo,mat);mesh.renderOrder=4;
 gridGrp=new THREE.Group();gridGrp.add(mesh);root.add(gridGrp);
}
G3D.build=function(h){
 if(!G3D.ready){pending=h;return}
 if(!h||!h.jp){G3D.on=false;return}
 if(h===G3D.hole&&G3D.on&&root&&H)return;
 if(building===h)return;
 const info=currentHoleInfo(),token=++buildToken;
 building=h;G3D.hole=h;G3D.on=false;
 const finish=(rich,theme)=>{
  if(building===h)building=null;
  if(token!==buildToken||G3D.hole!==h)return;
  if(isLinksKey(info.key))theme='links';
  try{
   buildH3(makeH3(h,rich,theme));
   if(token!==buildToken||G3D.hole!==h)return;
   G3D.setView('tee');G3D.on=true;
  }catch(e){console.warn('3D v2 홀 생성 실패',e);G3D.on=false}
 };
 const m=RICH_MAP[info.key];
 if(m){
  let settled=false;
  const tm=setTimeout(()=>{if(settled)return;settled=true;finish(null)},2200);
  richLoad(m[0]).then(d=>{if(settled||token!==buildToken)return;settled=true;clearTimeout(tm);const rh=pickRich(d,m[1],info.idx,h);finish(rh,(d&&d.theme)||'forest')}).catch(()=>{if(settled)return;settled=true;clearTimeout(tm);finish(null)});
 }else finish(null);
};

/* ---------- 시작 ---------- */
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',load);else load();
})();
