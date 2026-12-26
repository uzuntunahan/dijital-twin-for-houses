from pathlib import Path
import json,re
from docx import Document
from docx_builder.styles import *
from docx.shared import Cm,Pt
from docx.oxml.ns import qn
from docx.text.paragraph import Paragraph
from docx.enum.text import WD_ALIGN_PARAGRAPH as A
base=Path(__file__).resolve().parent
d=Document(base/'Dijital_Ikiz_Akilli_Ev_Makale.docx')
body=d._element.body
for e in list(body):
 if e.tag==qn('w:sectPr'): continue
 t=''.join(e.itertext())
 if 'Özgünlük Beyanı' in t: break
for node in list(body)[list(body).index(e):]:
 if node.tag!=qn('w:sectPr'): body.remove(node)
for p in d.paragraphs:
 if 'Blokzincir ve Temassız' in p.text or 'A Lightweight' in p.text:
  title='Akıllı Evler İçin Hibrit Blokzincir ve\nTemassız Etkileşim Destekli\nÜç Boyutlu Dijital İkiz' if 'Temassız' in p.text else 'A 3D Digital Twin for Smart Homes with Hybrid Blockchain and Touchless Interaction'
  p.runs[0].text=title
  for r in p.runs[1:]:r.text=''
for r in d.sections[0].header.paragraphs[0].runs:r.text='Dijital Dönüşüm   /   Akıllı evler için üç boyutlu dijital ikiz'
def para(t):
 p=add_body(d,t)
 p=d.paragraphs[-1]
 p.paragraph_format.line_spacing=1.22
 p.paragraph_format.widow_control=True
 for r in p.runs:r.font.size=Pt(11.5)
def page(t,main=False):
 (add_h1 if main else add_h2)(d,t)
 d.paragraphs[-1].paragraph_format.page_break_before=True
def sub(t):add_h2(d,t)
def fig(file,t,w=15.5):add_figure(d,base/'figures'/(file+'.png'),t,w)
def table(t,h,rows,widths):add_academic_table(d,t,h,rows,widths,font_size=9.5)
para('Bu çalışma yalnızca Dijital Dönüşüm dersi için hazırlanmıştır. Başka bir derste, projede veya platformda kullanılmayacaktır.')
page('1. ÖZET',True)
para('Akıllı evlerde her sensör ölçümünün ayrı bir blokzincir işlemiyle saklanması, ölçüm sıklığı arttıkça işlem maliyetini yükseltir. Bu çalışmada iki soru ele alınmıştır. Ham ölçümleri evde tutarak sonradan yapılan değişiklikleri saptamak mümkün müdür? Kullanıcı aynı ev modelini özel bir gözlük takmadan nasıl yönetebilir?')
para('Hidayat ve arkadaşlarının akıllı bina uygulaması [1] temel alınarak dört odalı bir ev simülatörü geliştirildi. Tarayıcıdaki üç boyutlu model, cihaz durumlarını WebSocket üzerinden alır. Dokunma, kamera ile el hareketi ve Türkçe sesli komut aynı kontrol servisine bağlanır. Sistem, ölçümleri SQLite içinde saklar ve her kayıt grubunun SHA-256 özetini akıllı sözleşmeye yazar.')
para('Yerel Hardhat deneyinde 20 kaydı ayrı ayrı zincire yazmak 1.999.940 gas, aynı grubun özetini yazmak 49.209 gas gerektirdi. Böylece zincir üzerindeki işlem maliyeti %97,54 azaldı. Altı rol ve cihaz eşleşmesi beklenen sonucu verdi. Bir ölçüm değiştirildiğinde sistem uyuşmazlığı saptadı. Bulgular yazılım simülasyonu ve yerel ağ koşullarıyla sınırlıdır.')
para('Anahtar kelimeler — Dijital ikiz, akıllı ev, blokzincir, veri bütünlüğü, temassız etkileşim.')
sub('Abstract')
para('We developed a browser-based digital twin of a simulated four-room home. Users can control devices through touch, hand gestures or Turkish voice commands. The service stores sensor readings in SQLite and records a SHA-256 digest for each batch on a local Hardhat network. For 20 readings, storing one digest consumed 49,209 gas compared with 1,999,940 gas for individual raw writes, a reduction of 97.54%. All six role and device combinations produced the expected access decisions. Verification detected a modified reading. These results describe local software tests. Physical sensors, user experience and public network confirmation times remain untested.')
page('2. GİRİŞ',True)
sub('2.1 Akıllı bina uygulamalarından ev yönetimine')
para('Hidayat ve arkadaşları [1] akıllı bina verilerini üç boyutlu bir ortamda sunmuş, HoloLens 2 üzerinden cihaz kontrolünü blokzincir kaydıyla birleştirmiştir. Çalışmanın önemli bir yönü, kullanıcının ışığı bulunduğu mekân üzerinden seçebilmesidir. Evde ise ortak bir ekranın birden fazla kişi tarafından kullanılabilmesi ve her kişinin aynı cihazlara erişememesi gerekir. Bu nedenle tasarımda oda seçimi ile rol kontrolü birlikte ele alınmıştır.')
para('Jia ve arkadaşları [2] akıllı binalarda algılama, haberleşme ve uygulama katmanlarını incelemiştir. Boje ve arkadaşları [3] yapıların dijital ikizlerinde fiziksel varlıklarla sayısal model arasındaki anlamlı veri bağlantısını tartışmıştır. Prototipte bu iki yaklaşım ortak oda ve cihaz kimlikleriyle uygulanır. Örneğin salon ışığına verilen komut aynı kimlik üzerinden hem cihaz kaydını hem de sahnedeki ışığı günceller. Fiziksel katmanı bir simülatör temsil eder.')
sub('2.2 Kayıt bütünlüğü ve erişim yetkisi')
para('Sadri ve arkadaşlarının derlemesi [4], yapılı çevrede dijital ikiz ile blokzincir bütünleşmesini ele alır. Bu projede veriyi saklama ve doğrulama görevleri ayrılmıştır. Ölçüm geçmişi yerel veritabanında sorgulanırken zincir kaydı, bu geçmişin sonradan değişip değişmediğini sınamak için kullanılır.')
para('Zhang ve arkadaşları [5] IoT kaynaklarına erişimin akıllı sözleşmelerle denetlenmesini incelemiştir. Gono ve arkadaşları [6] bu sorunu akıllı ev erişim yönetimi özelinde ele almıştır. Burada yetki kararı cihaz düzeyine indirilmiştir. Örneğin misafir salon ışığını kullanabilirken klimayı çalıştıramaz. Bu ayrım, evdeki bütün cihazlara aynı yetkiyi vermenin önüne geçer.')
page('2.3 Etkileşim yöntemlerinin karşılaştırılması')
para('Arissabarno ve arkadaşları [7] akıllı laboratuvarda karma gerçeklik ile blokzincir kaydını birleştirmiştir. Toreh ve arkadaşları [8] ise Endonezce sesli komutlarla laboratuvar cihazlarını yönetmiştir. Ev prototipinde güne başlarken tek bir ışığa dokunmak ve eller doluyken birden fazla ışığı sesle kapatmak gibi farklı kullanım durumları hedeflenmiştir.')
para('Zhang ve arkadaşlarının MediaPipe Hands çalışmasında [9] avuç tespiti ve el üzerindeki anahtar noktaların izlenmesi birlikte kullanılır. Alabdullah ve arkadaşları [10] akıllı ev hareket tanımada özellik birleştirme ve tekrarlayan sinir ağlarını araştırmıştır. Bu projede ek bir sınıflandırıcı eğitilmemiştir. El noktalarının konumuna göre belirlenen hareketin belirli bir süre korunması beklenir.')
table('Tablo 1. Mevcut çalışmaların prototipteki tasarım kararlarıyla ilişkisi',['Çalışma','İncelenen yaklaşım','Bu projedeki karşılığı'],[
['Hidayat vd. [1]','Başlıkla üç boyutlu bina kontrolü','Tarayıcıdan oda ve cihaz seçimi'],
['Jia vd. [2], Boje vd. [3]','Bina verisinin toplanması ve modele bağlanması','Ortak kimliklerle çift yönlü durum güncellemesi'],
['Sadri vd. [4]','Dijital ikiz ve blokzincir bütünleşmesi','Yerel ölçüm geçmişi ve zincirde paket özeti'],
['Zhang vd. [5], Gono vd. [6]','IoT erişim denetimi','Cihaz başına gereken en düşük rol'],
['Arissabarno vd. [7], Toreh vd. [8]','Laboratuvarda karma gerçeklik ve ses','Ev ortamı için tarayıcı ve Türkçe komutlar'],
['Zhang vd. [9], Alabdullah vd. [10]','El takibi ve hareket tanıma','Kamera görüntüsü üzerinde süreye bağlı onay']],[4,5.4,6.6])
sub('2.4 Araştırma sorusu')
para('Bu yöntemlerin birlikte kullanılması, daha az zincir işlemiyle geçmiş kayıtlardaki bir değişikliğin yakalanıp yakalanamayacağını sınamaya imkân verir. Deneylerde işlem başına gas, yanıt süresi, erişim kararı ve değiştirilen kaydın doğrulama sonucu ölçülmüştür.')
page('3. ÖNERİLEN YÖNTEM',True)
sub('3.1 Ev modeli ve durum güncelleme')
para('Salon, mutfak, yatak odası ve antre aynı yapılandırma dosyasında tanımlanır. React ve Three.js arayüzü bu tanımları sahneye taşır. Node.js servisi her iki saniyede bir dört alanın sıcaklık, nem, güç, hareket ve duman değerlerini üretir. İstemci ilk bağlantıda evin güncel durumunu, daha sonra WebSocket üzerinden değişiklikleri alır.')
fig('fig01_system_architecture','Şekil 1. Arayüz, simülasyon ve yerel blokzincir arasındaki veri akışı.')
sub('3.2 Cihaz denetimi ve otomasyon')
para('Kullanıcı bir cihaz seçtiğinde arayüz cihaz kimliğini, hedef durumu ve seçili rolü REST servisine iletir. Servis, cihazın gerektirdiği rolü ve akıllı sözleşmenin erişim kararını denetler. İzin verilen değişiklik bağlı istemcilere yayınlanır. Kapı kilidi gibi kritik işlemler ayrıca zincire kaydedilir.')
para('Duman değeri yapılandırılmış 300 ppm eşiğini aşarsa ilgili odadaki yüksek güçlü priz kapatılır. Ayrı bir kural, antre dışındaki bir odada art arda 12 ölçümde hareket algılanmazsa ve son 30 saniyede elle müdahale yoksa aydınlatmayı kapatır. Bunlar senaryo için seçilmiş yazılım kurallarıdır.')
page('3.3 Ölçüm paketlerinin oluşturulması ve doğrulanması')
para('Temel çalışmada [1] IoT verisi sözleşmeye metin biçiminde aktarılır. Önerilen yöntemde ölçümler yerel olarak birikir. Varsayılan eşik 20 kayıttır. Dört alan her turda birer ölçüm ürettiğinde bu eşik beş turda, yaklaşık 10 saniyede dolar. Paket büyüdükçe işlem sayısı azalır ancak ilk kaydın zincirde doğrulanabilir hâle gelmesi gecikir.')
fig('fig02_hybrid_sequence','Şekil 2. Kayıtların mühürlenmesi ve değiştirilmiş bir paketin sınanması.')
para('Her kayıt için kimlik, oda, sıcaklık, nem, güç, hareket, duman ve zaman alanları sabit sıraya konur. Sayısal sensör değerleri iki ondalık basamağa yuvarlanır. Sıralı dizi JSON biçimine dönüştürülür ve SHA-256 ile 32 baytlık özet hesaplanır. Akıllı sözleşme paket numarasını, kayıt sayısını ve özeti saklar.')
para('Doğrulama sırasında aynı paket SQLite üzerinden yeniden okunur. Yeni özet zincirdeki değerle eşleşirse VERIFIED, uyuşmazsa TAMPERED sonucu üretilir. Bu sınama, kaydın mühürlendiği andaki biçimine göre değişikliği gösterir. Sensörün ilk anda doğru ölçüm yaptığını kanıtlamaz ve eksik veriyi geri getirmez.')
page('3.4 Temassız etkileşim ve deney tasarımı')
para('Kamera akışında MediaPipe [9] ile izlenen el noktaları hareket sınıfına dönüştürülür. Aynı hareket 800 ms korununca komut gönderilir. Sonraki 2 saniyede yeni tetikleme engellenir. Kamera katmanı el takibini görüntü üzerine çizer. HoloLens ile sağlanan mekânsal yerleştirme işlevi bu prototipin kapsamı dışındadır.')
fig('fig03_mediapipe_fsm','Şekil 3. Hareketin algılanmasından cihaz komutuna kadar izlenen adımlar.')
para('Tek parmak salon ışığını, iki parmak mutfak ışığını ve üç parmak salon klimasını kontrol eder. Açık avuç giriş ve salon ışıklarını açar. Yumruk tüm ışıkları kapatır. Sesli kullanımda tarayıcının Web Speech API desteğiyle tanınan Türkçe ifadeler, tanımlanmış cihaz veya sahne eylemine yönlendirilir.')
sub('3.5 Karşılaştırma ölçütleri')
para('Aynı Hardhat sözleşmesinde her ölçümü ayrı bir metin olarak yazan storeRawString ile grup başına bir özet yazan storeBatchHash çalıştırıldı. Her paket büyüklüğü için ham işlemlerin gas değerleri toplandı. Tasarruf yüzdesi 100 × (1 − paket işleminin gas değeri / ham işlemlerin toplam gas değeri) olarak hesaplandı.')
para('İkinci deneyde otomatik paketleme durduruldu. Her ölçüm turunda beş cihaz komutu gönderildi. HTTP yanıtı ve ilgili cihazın WebSocket olayının gelişi ayrı kaydedildi. Ardından beş paket mühürlendi ve son pakette kasıtlı değişiklik sınandı.')
page('4. UYGULAMA SONUÇLARI',True)
sub('4.1 Üç boyutlu ev arayüzü')
para('Şekil 4, yerel servise bağlı tarayıcıdaki başlangıç görünümünü gösterir. Kullanıcı salonu seçtiğinde sıcaklık, nem, anlık güç ve duman verileri sağ panelde birlikte görünür. Aydınlatma ve klima aynı paneldeki kartlardan yönetilebilir.')
fig('desktop','Şekil 4. Canlı yerel simülasyon ve oda kontrolü, 1440 × 900 piksel.')
sub('4.2 Test ortamı')
para('Ölçümler Windows x64 üzerinde Intel Core i5-11400H işlemcili, 31,74 GiB bellekli bilgisayarda Node.js 26.13.0 ile alındı. Deney betiği SQLite veritabanını bellekte açar ve gömülü Hardhat ağı kullanır. Normal çalışmada ölçümler SQLite dosyasında tutulabilir. Disk yazma gecikmesi ölçüme dâhil değildir.')
para('Arka uç entegrasyon testi ve altı akıllı sözleşme testi geçti. Ön yüzün üretim derlemesi tamamlandı. Bunlar yazılım bileşenlerinin çalışmasını sınar. Kamera, mikrofon ve gerçek ev donanımındaki başarı oranı ölçülmedi.')
page('4.3 Mobil görünüm ve kullanım senaryosu')
tbl=d.add_table(rows=1,cols=2)
tbl.autofit=False
for i,w in enumerate([7.4,8.6]):
 tbl.columns[i].width=Cm(w)
 tbl.cell(0,i).width=Cm(w)
tbl.cell(0,0).paragraphs[0].add_run().add_picture(str(base/'figures/mobile.png'),width=Cm(6.9))
c=tbl.cell(0,1)
for i,(title,t) in enumerate([('Oda seçimi','Dar ekranda model kullanılabilir alanın çoğunu kaplar. Oda etiketleri görünür kalır. Kullanıcı modeldeki oda adından seçim yapabilir.'),('Komut verme','Kullanıcı ışıkları tek tek yönetebilir veya tümünü kapatan sahneyi seçebilir. Rol seçici, aynı işlemi misafir ve sakin olarak denemeyi sağlar.'),('Durum takibi','Uygulama, sunucudan gelen cihaz değişikliğini ilgili odaya yansıtır. Ekranın üst kısmındaki bütünlük göstergesi son doğrulama sonucunu sunar.'),('Deney sınırı','Görüntü, masaüstü tarayıcısının görünüm alanı daraltılarak alındı. Fiziksel telefon ile tablet arasında ağ veya dokunma gecikmesi ölçülmedi.')]):
 p=c.add_paragraph();r=p.add_run(title);r.bold=True;r.font.color.rgb=NAVY
 p=c.add_paragraph(t);p.paragraph_format.line_spacing=1.2
 for r in p.runs:r.font.size=Pt(11)
p=d.add_paragraph('Şekil 5. Tarayıcıda 430 × 932 piksel mobil görünüm.');p.alignment=A.CENTER
p.runs[0].italic=True;p.runs[0].font.size=Pt(10)
page('4.4 Zincir işlem maliyeti')
para('Tablo 2’deki iki sütun aynı yerel ağdaki deneyden gelir. Hidayat ve arkadaşlarının [1] uygulaması karşılaştırma yöntemine esin vermiştir. Yüzdelerin paydasında o yayındaki tek işlem değeri kullanılmamıştır.')
gas=json.loads((base.parent/'blockchain/benchmark-results.json').read_text())['scenarios']
def tr(x):return f'{x:,}'.replace(',','.') if isinstance(x,int) else f'{x:.2f}'.replace('.',',')
table('Tablo 2. Kayıt sayısına göre yerel Hardhat ölçümleri',['Kayıt','Ham toplam (gas)','Özet (gas)','Tasarruf'],[[str(g['recordCount']),tr(g['baselineGas']),tr(g['hybridGas']),'%'+tr(g['savingsPercent'])] for g in gas],[2.5,5,4.5,4])
fig('fig04_gas_comparison','Şekil 6. Aynı sözleşmede ham kayıt ve paket yazma maliyeti. Soldaki eksen logaritmiktir.')
para('20 kaydın ayrı ayrı yazılması 1.999.940 gas tüketti. Tek özet için 49.209 gas harcandı. 100 kayıtta özet maliyeti yine 49.209 gas olurken ham toplam 9.999.700 gas değerine ulaştı. Ölçülen özet maliyeti 49.197–49.209 gas aralığındadır. Bu sonuç zincir dışı depolama, hesaplama veya parasal ağ ücretlerini içermez.')
para('Ayrı bir servis deneyinde ilk paket 68, izleyen dört paket 20’şer kayıt içerdi. Mühürleme süreleri sırasıyla 7,30, 4,18, 4,72, 5,32 ve 4,62 ms oldu. Beş isteğin ortalaması 5,23 ms’dir. Bu değere paketin dolmasını bekleme süresi dâhil değildir.')
page('4.5 Yanıt süreleri ve kaynak kullanımı')
para('Yerel deneyde 12 turda toplam 60 cihaz kontrol isteği gönderildi. HTTP süresi isteğin yanıtına kadar, WebSocket süresi ise komutun başlatılmasından değişiklik bildiriminin yerel istemciye ulaşmasına kadar ölçüldü. İki ölçüm aynı komutu farklı noktalarda gözlemlediği için süreler toplanmaz.')
m=json.loads((base/'experimental-metrics.json').read_text(encoding='utf8'))
table('Tablo 3. Beşer komutluk turlarda süreç belleği ve ortalama gecikmeler',['Tur','RSS (MiB)','V8 (MiB)','HTTP (ms)','WebSocket (ms)'],[[str(x['sample'])]+[tr(float(x[k])) for k in ('rssMb','heapUsedMb','avgControlLatencyMs','avgWsLatencyMs')] for x in m['resourceProfile12Samples']['samples']]+[['Ortalama','132,18','38,51','4,49','3,75']],[2.5,3,3,3.5,4])
para('HTTP süreleri 2,21–34,11 ms arasında değişti. İsteklerin 95. yüzdelik değeri 5,99 ms oldu. İlk turdaki 9,83 ms ortalama sonraki turlardan yüksekti. En uzun tek isteğin 34,11 ms sürmesi, ortalamanın tek başına bütün gecikmeleri açıklamadığını gösterir.')
para('Ölçüm betiği, yerel istemci ve gömülü ağ aynı Node.js sürecinde çalıştı. Bu sürecin ortalama yerleşik belleği (RSS) 132,18 MiB, işlemci süresinin geçen süreye oranı ortalama %18,08 oldu. Bu ölçümlerin kapsamı [1]’deki VMware sanal makinesinden farklıdır. Bu nedenle iki sistem arasında bir bellek tasarrufu yüzdesi hesaplanmadı.')
page('4.6 Veri bütünlüğü ve erişim kararları')
fig('audit','Şekil 7. Yerel test oturumunda bir kayıt değiştirildikten sonra görülen TAMPERED uyarısı.')
para('Ölçüm betiğinde 5 numaralı paket önce 4,28 ms’de doğrulandı. Bir ölçüm değiştirildikten sonra doğrulama 3,57 ms’de uyuşmazlık bildirdi. Kayıt geri yüklendiğinde 3,11 ms’de yeniden VERIFIED sonucu alındı. Şekil 7 aynı akışın ayrı bir arayüz oturumunda tekrarlanmasını gösterir.')
table('Tablo 4. Beklenen ve gözlenen HTTP erişim kararları',['Rol','Cihaz','Beklenen','Gözlenen','Süre (ms)'],[[x['role'],{'living_light':'Salon ışığı','living_ac':'Salon kliması','entrance_lock':'Giriş kilidi'}[x['deviceId']],x['expectedStatus'],x['actualStatus'],tr(x['latencyMs'])] for x in m['rbacSecurityMatrix']['cases']],[3,4,3,3,3])
para('200 kodu izin verilen, 403 kodu reddedilen isteği gösterir. Altı karar da beklenenle eşleşti. Bu örneklem bütün cihaz ve rol birleşimlerini kapsamaz.')
page('5. SONUÇLAR',True)
sub('5.1 İyileştirmenin değerlendirilmesi')
para('Yerel deneyde bir kayıt grubunun tek özetle temsil edilmesi, 20 ölçüm için zincirdeki yazma maliyetini %97,54 azalttı. Değiştirilen paket doğrulamada saptandı. Böylece ölçümlerin tamamını sözleşmeye yazmadan kayıt geçmişini denetlemek mümkün oldu. Bu tercihin karşılığında ham verilerin saklanması ve yedeklenmesi evdeki servisin sorumluluğunda kaldı.')
para('100 kayıtlık seçenek en yüksek oransal tasarrufu sağladı. Ancak varsayılan üretim hızında 100 kayıt yaklaşık 50 saniyede, 20 kayıt yaklaşık 10 saniyede toplanır. Daha kısa doğrulama bekleme süresi için prototipte 20 kayıtlık eşik tercih edilmiştir.')
sub('5.2 Dijital dönüşüm açısından değerlendirme')
para('Mutfak senaryosunda simülatör 420 ppm değeri ürettiğinde 300 ppm eşiği aşıldı. Sistem uyarı oluşturdu ve sanal prizi kapattı. Test isteği 5,66 ms sürdü. Bu süre yazılımın karar ve durum güncelleme süresidir. Fiziksel bir rölenin tepki süresi ölçülmedi.')
para('Bu örnekte ölçüm, karar ve uygulama aynı süreçte birleşir. Ev sakini farklı cihaz ekranlarını tek tek kontrol etmek yerine ev modelinden sonucu izleyebilir. Benzer biçimde aydınlatma kuralı gereksiz açık kalma süresini azaltmayı hedefler. Enerji tüketiminde fiilî tasarruf ölçülmemiştir.')
sub('5.3 Sınırlılıklar ve gelecek çalışmalar')
para('Arayüzde rol kullanıcı tarafından seçilir. Sunucu bu rolü esas aldığı için mevcut deney erişim kurallarını sınar, kişinin kimliğini doğrulamaz. Gerçek kurulumda rolün doğrulanmış bir kullanıcı hesabından alınması, hesapların sözleşme adreslerine bağlanması ve gösterim amaçlı veri değiştirme işlevlerinin kapatılması gerekir.')
para('Sonraki deneyde fiziksel sensörler ile tarayıcılar farklı cihazlarda çalıştırılabilir. El hareketi ve sesli komut için aynı görevlerin tamamlanma süresi, başarısız deneme sayısı ve yanlış tetikleme oranı ölçülebilir. Yerel Hardhat süreleri genel ağ onay sürelerine genellenemez.')
page('6. KAYNAKLAR',True)
refs=json.loads((base/'verified-references.json').read_text(encoding='utf8'))
for n,i in enumerate([1,5,3,18,13,21,23,25,28,29],1):
 item=refs[i-1]
 title=item['ieee'].split('“')[1].split('”')[0].rstrip(',')
 author=['W. N. Hidayat et al.','M. Jia, A. Komeily, Y. Wang, and R. S. Srinivasan','C. Boje, A. Guerriero, S. Kubicki, and Y. Rezgui','H. Sadri et al.','Y. Zhang, S. Kasahara, Y. Shen, X. Jiang, and J. Wan','A. Gono, I. Pisařovic, M. Zejda, J. Landa, and D. Procházka','C. Arissabarno et al.','F. Toreh et al.','F. Zhang et al.','B. I. Alabdullah et al.'][n-1]
 venue=['Proc. IEEE International Symposium on Consumer Technology (ISCT), 2024','Automation in Construction, vol. 101, pp. 111–126, 2019','Automation in Construction, vol. 114, Art. 103179, 2020','Sustainability, vol. 15, no. 4, Art. 3713, 2023','IEEE Internet of Things Journal, vol. 6, no. 2, pp. 1594–1605, 2019','European Journal of Business Science and Technology, vol. 10, no. 2, pp. 225–241, 2024','Proc. International Electronics Symposium (IES), pp. 211–217, 2023','Proc. International Conference on Electrical Engineering, Computer Science and Informatics (EECSI), pp. 418–423, 2023','arXiv:2006.10214, 2020','Sensors, vol. 23, no. 17, Art. 7523, 2023'][n-1]
 p=d.add_paragraph()
 f=p.paragraph_format;f.keep_together=True;f.left_indent=Cm(.85);f.first_line_indent=Cm(-.85);f.space_after=Pt(8);f.line_spacing=1.12
 p.add_run(f'[{n}]  ').bold=True
 p.add_run(f'{author}, “{title},” ')
 p.add_run(venue).italic=True
 p.add_run('. doi: '+item['doi']+'.').font.color.rgb=NAVY
 for r in p.runs:r.font.size=Pt(10.5)
for p in d.paragraphs[:7]:
 p.paragraph_format.space_after=Pt(16)
 p.paragraph_format.line_spacing=1.2
for p in d.paragraphs:
 if re.match(r'^[1-6]\. [A-ZÖÜŞİÇĞ]',p.text):p.style='Heading 1'
 elif re.match(r'^[1-6]\.\d ',p.text):p.style='Heading 2'
for rel in list(d.part.rels.values()):
 if rel.reltype.endswith('/image') and ('r:embed="'+rel.rId+'"') not in d._element.xml:d.part.drop_rel(rel.rId)
dest=base/'Akilli_Ev_Dijital_Ikiz_Rapor.docx'
d.save(dest)
d=Document(dest)
text='\n'.join(p.text for p in d.paragraphs)
before,after=text.split('6. KAYNAKLAR')
assert set(re.findall(r'\[(\d+)\]',before.split('2. GİRİŞ')[1].split('3. ÖNERİLEN')[0]))==set(re.findall(r'\[(\d+)\]',after))==set(map(str,range(1,11)))
assert len(d.inline_shapes)==7
print(len(d.paragraphs),len(d.tables),len(d.inline_shapes),text[:370])

