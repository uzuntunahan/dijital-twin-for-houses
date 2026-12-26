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
para('Yerel Hardhat deneyinde 20 kaydı ayrı ayrı zincire yazmak 1.999.940 gas, aynı grubun özetini yazmak 49.209 gas gerektirdi. Böylece zincir üzerindeki işlem maliyeti %97,54 azaldı. Tek işlemde toplu ham veri yazımına göre ise ayrı bir deneyde %93,32 azalma görüldü. Üç rol ile sekiz cihazın 24 eşleşmesi beklenen sonucu verdi. Beş farklı paket boyutunda değiştirilen 15 kayıt grubunun tamamı saptandı. Bulgular yazılım simülasyonu ve yerel ağ koşullarıyla sınırlıdır.')
para('Anahtar kelimeler — Dijital ikiz, akıllı ev, blokzincir, veri bütünlüğü, temassız etkileşim.')
sub('Abstract')
para('We developed a browser-based digital twin of a simulated four-room home. Users can control devices through touch, hand gestures or Turkish voice commands. The service stores sensor readings in SQLite and records a SHA-256 digest for each batch on a local Hardhat network. For 20 readings, storing one digest consumed 49,209 gas compared with 1,999,940 gas for individual raw writes, a reduction of 97.54%. A separate test against a single transaction storing all readings reduced gas use by 93.32%. All 24 role and device combinations produced the expected decisions. Verification detected changes in all 15 modified batches. These results describe local software tests. Physical sensors, user experience and public network confirmation times remain untested.')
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
# İkinci baskı için ek bölümler
page('2.5 Dijital ikizin kapsamı ve fiziksel karşılık')
para('Bir konut modelinde salon ışığını sarı renkle göstermek, ışığın gerçek durumunu bildiğimiz anlamına gelmez. Bu ayrım, dijital ikizin hangi işlevlerinin sınandığını tanımlarken önemlidir. Tao ve arkadaşlarının endüstriyel dijital ikizlere ilişkin incelemesi [11], fiziksel varlık, model ve veri arasındaki bağlantıyı değerlendirmek için bir çıkış noktası sunar. Ev ölçeğinde bu bağlantı, örneğin bir lambayla onu temsil eden sahne nesnesi arasında kurulur.')
para('Verma ve arkadaşları [12] akıllı binalarda algılama, kontrol ve IoT altyapısını birlikte inceler. Bir ışığın durumunu algılayan katman ile komutu uygulayan katman ayrı ayrı gözlenebilirse bir arızanın kaynağı bulunabilir. Prototipte her iki işlevi aynı sunucu yürütür. Bu nedenle cihaz durumunun ekranda değişmesi uygulama içindeki döngünün kapandığını gösterir. Fiziksel bir anahtarın hareketi bağımsız olarak gözlenmemiştir.')
sub('Modelde kimlik ve bağlam')
para('Ramonell ve arkadaşları [13] yapılı varlıkların verilerini bilgi grafı aracılığıyla bütünleştirir. Bir konut için benzer bir ilişki, her cihazın bir oda kimliği taşımasıyla kurulabilir. Örneğin “mutfak” etiketi değişse bile mutfak prizinin bağlı olduğu oda kimliği sabit kalır. Prototip bu bağı küçük bir yapılandırma dosyasıyla yönetir. Bir cihazın birden fazla bölgeye hizmet ettiği merkezi iklimlendirme gibi durumlarda bu basit bağ yetersiz kalabilir.')
table('Tablo 2. Modelin doğrulanabilen işlevleri ve kapsam sınırı',['İşlev','Prototipte gözlenen kanıt','Fiziksel kurulumda ek kanıt'],[
['Ölçüm','Oda kimliği ve zaman içeren kayıt','Kalibre edilmiş sensörün çıktısı'],
['Kontrol','Komut sonrası sunucu durumu','Cihazdan bağımsız durum bildirimi'],
['Görselleştirme','Oda ve cihazların aynı modelde gösterimi','Gerçek konum ve boyutlarla eşleştirme'],
['Geçmiş denetimi','Paketin yeniden doğrulanması','Ölçümün kaynağını doğrulayan cihaz kaydı']],[3.3,6.2,6.5])
page('2.6 Ev otomasyonu ve kullanıcı gereksinimleri')
para('Marikyan ve arkadaşları [14] akıllı ev literatürünü kullanıcı açısından ele alır. Bu bakış, cihaz sayısından çok gündelik bir işin nasıl tamamlandığını incelemeyi gerektirir. Örneğin evden ayrılan bir kişinin amacı her bir ışığın durumunu ayrı ayrı değiştirmekten daha geniştir. Geride neyin açık kaldığını ve kapının kilitlenip kilitlenmediğini bilmek ister.')
para('Stolojescu-Crisan ve arkadaşlarının IoT tabanlı ev otomasyonu uygulaması [15], cihaz yönetiminin bütünleşik bir sistem olarak ele alınmasına örnektir. Bizim uygulamamızdaki tek cihaz ve toplu sahne ayrımı, bu bütünleşmenin iki farklı kullanım biçimidir. Kullanıcı mutfak ışığını tek başına değiştirebilir ya da evden çıkarken erişebildiği birden çok cihazı tek komutla kapatabilir.')
sub('Rol değiştiğinde görev de değişir')
para('Misafirin salon ışığını kontrol etmesi normal bir gündelik ihtiyaçtır. Aynı kişinin giriş kilidini yönetmesine izin verilmesi ise farklı bir karar gerektirir. Erişim yönetimini ele alan çalışmalar [5], [6] ışığında, tek bir sahnenin anlamını yalnızca düğme adıyla açıklamanın yetersiz kaldığını düşündük. Bu yüzden deneylerde komuttan sonra açık kalan cihazları ayrıca saydık.')
table('Tablo 3. Kullanım durumlarından türetilen değerlendirme soruları',['Durum','Kullanıcının amacı','Başarıyı değerlendirme yolu'],[
['Eve giriş','Giriş ve salonu aydınlatmak','İki ışığın durumunu ayrı ayrı okumak'],
['Evden çıkış','Açık yükleri ve kilidi kontrol etmek','Rol bazında açık cihazları ve kilidi saymak'],
['Mutfakta çalışma','Eller doluyken komut vermek','Sesin tanınmasını ve cihaz kararını ayrı ölçmek'],
['Sonradan denetim','Bir kayıtta değişiklik olup olmadığını görmek','Aynı paket numarasını önce ve sonra doğrulamak']],[3.6,5.3,7.1])
para('İlk iki sütun tasarım hedeflerini gösterir. Son sütundaki ses tanıma ölçümü kullanıcı katılımı gerektirdiği için bu sürümde açık bir araştırma sorusu olarak kalmıştır.')
page('2.7 Enerji verisi hangi kararı destekler?')
para('Shah ve arkadaşları [16] akıllı binalarda enerji tüketiminin iyileştirilmesine yönelik teknikleri inceler. Van Cutsem ve arkadaşları [17] ise birden fazla akıllı binanın ortak enerji yönetimini blokzincir üzerinden ele alır. İki çalışma, kararın verildiği ölçeğin önemini gösterir. Bir evde boş kalan odanın ışığını kapatmak için gereken bilgiyle, binalar arasında enerji paylaşımı için gereken bilgi farklıdır.')
para('Prototipte karar birimi odadır. Işık ve klima gibi cihazların açık olma durumu ile tanımlı güçleri birleştirilir. Bir hareket kaydının ardından aydınlatmayı hemen kapatmak, yalnızca birkaç saniye hareketsiz kalan kişiyi etkileyebilir. Bunun için ardışık ölçümler izlenir ve son manuel müdahale zamanı göz önüne alınır. Bu tercihin kullanıcı konforuna etkisi deneysel olarak ölçülmemiştir.')
sub('Anlık güç ile dönemsel tüketim')
para('Arayüzde watt cinsinden görülen bir değer belirli bir andaki yükü temsil eder. Bir enerji tasarrufu iddiası için bu yükün ne kadar süre devam ettiğini de bilmek gerekir. Sabit güç varsayımı altında tüketim, watt değerinin saat cinsinden süreyle çarpılıp 1.000’e bölünmesiyle kWh olarak bulunur.')
table('Tablo 4. Aynı odada aydınlatmanın varsayımsal bir saatlik etkisi',['Durum','Oda gücü','Bir saatte enerji','Kapalı duruma göre fark'],[
['Işık kapalı','10 W','0,010 kWh','0,000 kWh'],
['%50 parlaklık','22 W','0,022 kWh','0,012 kWh'],
['%100 parlaklık','34 W','0,034 kWh','0,024 kWh']],[4.1,3,4.2,4.7])
para('Tablo 4, klimanın kapalı olduğu salon modeli için hesap örneğidir. Tam parlaklıktan yarı parlaklığa geçince aydınlatma yükü yarıya inerken toplam oda gücü 34 W’tan 22 W’a iner. Aradaki fark, oda başına sabit bekleme yükünden kaynaklanır. Bir saatlik gerçek tüketim kaydedilmemiştir.')
page('2.8 Bina yönetiminde kayıt ve sorumluluk')
para('Siountri ve arkadaşları [18] blokzincir, nesnelerin interneti ve yapı bilgi modellemesini birlikte inceler. Xu ve arkadaşları [19] akıllı bina sisteminin yönetimine yönelik merkeziyetsiz bir uygulama sunar. Bu örneklerden hareketle bir kayıt için üç ayrı soruyu ele aldık. Ölçüm hangi varlığa aittir? İşlemi kim başlatmıştır? Kayıt daha sonra değişmiş midir? Bu soruların her biri farklı bir kanıt gerektirir.')
para('Rahman ve arkadaşlarının DistBlockBuilding çalışması [20], akıllı bina yönetiminde yazılım tanımlı ağlarla dağıtık kayıt yaklaşımını birlikte ele alır. Bizim deney ortamımız tek bilgisayarda çalışır. Uygulama, akıllı sözleşme çağrısının yapıldığını sınayabilir. Farklı ağ işletmecilerinin birbirine güvenmediği bir kurulumdaki uzlaşmayı veya ağ bölünmesini temsil etmez.')
table('Tablo 5. Kayıtların yanıtladığı sorular',['Soru','Prototipteki kanıt','Kalan belirsizlik'],[
['Hangi odada?','Ölçümle birlikte saklanan oda kimliği','Sahada cihaz yanlış odaya yerleştirilmiş olabilir.'],
['Hangi işlem?','Kritik komutun hedefi, eylemi ve işlem kimliği','İstemcide seçilen rol gerçek kişinin kimliğini kanıtlamaz.'],
['Hangi paket?','Paket numarası, kayıt sayısı ve özet','Zincir kaydı ham veriyi yeniden üretmez.'],
['Hangi anda?','Ölçüm zamanı ve mühür kaydı','Cihaz saati ve sunucu saati ayrı ayrı sınanmadı.']],[3.2,5.7,7.1])
sub('Depolama kararı')
para('Sıcaklığın gün içindeki değişimini göstermek için her ölçüme ulaşmak gerekir. Buna karşılık geçmişteki bir grubun korunup korunmadığını sınamak için tek bir karşılaştırma değeri yeterlidir. Bu nedenle sık sorgulanan veriler yerelde tutulmuş, zincire paket düzeyinde doğrulama bilgisi aktarılmıştır. Yerel verinin yedeklenmesi bu tasarımda ayrıca planlanmalıdır.')
page('2.9 Yetki, güven ve denetim yaklaşımları')
para('Novo [21] IoT ortamlarında ölçeklenebilir erişim yönetimini, Saeed ve arkadaşları [22] ise akıllı bina bağlamında güven yönetimini inceler. Yetki kontrolü bir rolün hangi işlemi yapabileceğiyle ilgilidir. Bir ölçümün doğru cihazdan geldiği ve güvenilir olduğu ise farklı bir sorudur. Örneğin yöneticinin bir komut vermeye yetkili olması, bağlı sensörün doğru sıcaklık ürettiği anlamına gelmez.')
para('Liu ve arkadaşları [23] akıllı evde mesaj doğrulama ve denetimi konsorsiyum blokzinciri üzerinden ele alır. Prayudi ve arkadaşları [24] açık kaynaklı bir IoT platformuna Hyperledger Besu ile özel blokzincir desteği ekler. Bu iki yaklaşımda ağın kimler tarafından işletildiği bir tasarım konusudur. Yerel Hardhat ağının bu projedeki görevi ise aynı sözleşmeyi farklı denemelerde tekrar çalıştırabilmektir.')
sub('Deney ortamının seçimi')
table('Tablo 6. Yetkilendirme ve kayıt düzeylerinin karşılaştırılması',['İnceleme düzeyi','İlgili çalışma','Prototipte sınanan davranış'],[
['Kaynağa erişim','Novo [21], Zhang vd. [5]','Tek cihaz için izin veya ret kararı'],
['Ev düzeyinde erişim','Gono vd. [6]','Toplu sahnede role göre işlem gören cihazlar'],
['Güven ve denetim','Saeed vd. [22], Liu vd. [23]','Mühürleme sonrasındaki kayıt değişikliği'],
['Ağ kurulumu','Prayudi vd. [24]','Gömülü yerel ağda tekrarlanabilir sözleşme çağrıları']],[4.1,4.6,7.3])
para('Bu ayrım sonuçların yorumunu da etkiler. Örneğin cihaz kontrol isteğinin reddedilmesi, yalnızca o istek için izin kuralının uygulandığını gösterir. Kayıt denetimi ise ayrı bir deneyde, bir ölçüm değiştirilerek sınanmıştır. İki sonuç tek bir güvenlik başarı yüzdesinde birleştirilmemiştir.')
page('2.10 Üç boyutlu sunum ve temel çalışmadan ayrılan yönler')
para('Achmad ve arkadaşları [25] Magic Leap ile IoT cihazlarının karma gerçeklik ortamında kullanılmasını ele alır. Hanfati ve arkadaşlarının WebXR eğitim uygulaması [26] tarayıcı üzerinden etkileşimli üç boyutlu içeriğe farklı bir kullanım alanından örnek verir. Varlık ve Dursun [27] ise yapı ve coğrafi bilgi modellerinin web istemcisinde sunumunu inceler. Bu çalışmaların ortak tasarım sorusu, kullanıcının hangi bilgiyi hangi ekran üzerinden göreceğidir.')
para('Hidayat ve arkadaşlarının çalışmasında [1] kullanıcı başlık aracılığıyla ortamdaki cihazlarla etkileşir. Ev prototipinde kullanıcı, karşısındaki ekranda evin tamamını görür. Bu tercih aynı anda birden fazla odayı karşılaştırmayı kolaylaştırmayı hedefler. Ancak başlıkla sağlanan mekânsal hizalama ve derinlik deneyimi kaybolur. Kullanıcı tercihleri ölçülmeden iki arayüz arasında ergonomik üstünlük kurulamaz.')
para('Sadri [28], dijital ikiz ve blokzincirin bina yönetiminde yapay zekâyla bütünleştirilmesini inceler. Bizim karar mantığımızdaki duman eşiği ve hareketsizlik sayacı önceden tanımlıdır. Kamera modülündeki el noktası çıkarımı ile evin otomasyon kararları farklı görevlerdir. Ev kontrol kuralları kullanıcı davranışından öğrenmez.')
table('Tablo 7. Temel çalışmadan hareketle belirlenen geliştirmeler',['Boyut','Hidayat vd. [1]','Önerilen çözüm ve bedeli'],[
['Etkileşim','HoloLens 2 ile karma gerçeklik','Ortak ekran ve temassız komutlar. Mekânsal hizalama yok.'],
['Kayıt','IoT verisinin metin olarak iletilmesi','Paket özeti. Ham geçmiş yerel yedek gerektirir.'],
['Altyapı','VMware üzerinde IoT platformu','Yerel Node.js süreci. Dağıtık işletim sınanmadı.'],
['Değerlendirme','Kullanıcı değerlendirmesi ve sistem ölçümleri','İşlev, maliyet ve süre testleri. Kullanıcı anketi yapılmadı.']],[3.2,5.2,7.6])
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
page('3.6 Cihaz modeli ve başlangıç durumu')
para('Önerilen dijital ikiz mimarisinin uygulanabilirliğini değerlendirmek amacıyla örnek akıllı bina olarak 95 m² büyüklüğünde, tek katlı, 2+1 müstakil bir konut modellenmiştir. Her cihaz bir odaya bağlıdır. Kullanıcıya gösterilen ad, sunucudaki sabit cihaz kimliğinden ayrı tutulur. Böylece salon ışığına bir karttan veya el hareketiyle erişen iki komut aynı cihaz kaydına ulaşır.')
cfg=json.loads((base.parent/'shared/houseConfig.json').read_text(encoding='utf8'))
names=['Salon ışığı','Salon kliması','Mutfak ışığı','Mutfak prizi','Yatak odası ışığı','Yatak odası kliması','Antre ışığı','Giriş kilidi']
assert [v['id'] for v in cfg['devices']]==['living_light','living_ac','kitchen_light','kitchen_plug','bedroom_light','bedroom_ac','entrance_light','entrance_lock']
table('Tablo 8. Yeni veritabanında sekiz cihazın yapılandırması',['Cihaz','Kimlik','Güç (W)','Başlangıç','En düşük rol'],[[a,v['id'],v['powerWatts'],('Kilitli' if v['type']=='door_lock' else 'Açık' if v['defaultState'] else 'Kapalı'),v['minRole']] for a,v in zip(names,cfg['devices'])],[4,3.8,2,2.8,3.4])
sub('Durum ve değer alanlarının birlikte okunması')
para('Bir ışık için açık olma durumu ile parlaklık farklı alanlardır. Salon ışığının varsayılan parlaklığı %80’dir. Işık kapatıldığında değeri sıfırlanır. Yeniden açılırken pozitif bir değer verilmemişse yapılandırmadaki varsayılan parlaklık kullanılır. Bu davranış, önceki parlaklığın her durumda korunacağı anlamına gelmez.')
para('Klimada değer hedef sıcaklıktır. Kapalı bir klima için kayıtlı hedef sıcaklığın bulunması, cihazın güç çektiğini göstermez. Kilitte ise doğru mantıksal değer kilitli durumu temsil eder. Bu nedenle evin durumunu özetlerken kilit diğer açık cihazlarla birlikte sayılmamıştır.')
para('Tablodaki güçler simülatöre verilen sabitlerdir. Örneğin salon klimasının 1.200 W değeri bir ürünün ölçülen tüketimi olarak yorumlanmamalıdır. Aynı yapılandırmayla çalışan iki deneyin karşılaştırılabilmesi için bu sabitler deneyler arasında değiştirilmemiştir.')
page('3.7 Sensör üretimi ve karar kuralları')
para('Simülatör her oda için bir önceki ölçümü saklar. Klima açıkken oda sıcaklığı hedefe doğru ilerler. Aradaki farkın %20’si değişim adımı olarak alınır. Tek turdaki artış veya azalış 0,3 °C ile sınırlıdır ve sonuç bir ondalık haneye yuvarlanır. Böylece komut gönderildiği anda sıcaklığın hedefe sıçraması önlenir.')
table('Tablo 9. Hedefi 22 °C olan klima için örnek hesaplar',['Başlangıç','Farkın %20’si','Uygulanan adım','Sonraki sıcaklık'],[
['25,0 °C','−0,60 °C','−0,30 °C','24,7 °C'],
['23,0 °C','−0,20 °C','−0,20 °C','22,8 °C'],
['22,0 °C','0,00 °C','0,00 °C','22,0 °C'],
['20,0 °C','+0,40 °C','+0,30 °C','20,3 °C']],[3.5,4.1,4.2,4.2])
para('Satırlar birbirinden bağımsız örneklerdir. Sıcaklık güncellemesi duvarların ısı iletimini, açık bir pencereyi veya dış hava koşullarını içermez. Klima kapalıyken küçük rastlantısal değişimler uygulanır ve sonuç 19,5–26,8 °C arasında tutulur. Nem için de %36–62 aralığı kullanılır.')
sub('Hareket ve duman olayları')
para('Her turda hareket bilgisinin tersine dönme olasılığı %20’dir. Hareket algılanmayan ardışık turlar sayılır. Hareket tekrar görüldüğünde sayaç sıfırlanır. İki saniyelik normal aralıklarla 12 tur yaklaşık 24 saniyeye karşılık gelir. Kullanıcı kısa süre önce odaya komut gönderdiyse 30 saniyelik koruma süresi de dolmalıdır. İki koşul birlikte sınandığından süreler doğrudan toplanmaz.')
para('Olağan duman değerleri 12–55 ppm aralığında tutulur. Gösterim komutu seçilen odanın değerini 420 ppm yaparak normal aralığın dışındaki bir olayı üretir. Bu ayrım, normal çalışma sırasında rastgele bir alarm beklemeden aynı kuralın kontrollü olarak sınanmasını sağlar. Değerler bir yangın algılama standardını temsil etmez.')
page('3.8 İstemci ve sunucu arasındaki veri akışı')
para('Arayüz ilk açıldığında mevcut durum tek istekte alınır. Daha sonra WebSocket olaylarıyla değişen oda veya cihaz bilgisi yenilenir. Kullanıcı bir kartı seçtiğinde komutun yanıtı ile diğer istemcilere gönderilen bildirim farklı kanallardan ulaşabilir. Bu nedenle deney betiği cihazın kimliğini beklenen olayla eşleştirir.')
table('Tablo 10. Deney sırasında kullanılan temel HTTP çağrıları',['Yöntem','Yol','İşlev'],[
['GET','/api/state','Odaları, cihaz durumlarını ve son paket bilgisini okur.'],
['POST','/api/devices/:deviceId/control','Tek cihaz için hedef değer ve rol gönderir.'],
['POST','/api/scenes/execute','Birden fazla cihaz için sahne çalıştırır.'],
['POST','/api/blockchain/commit-batch','Bekleyen ölçümleri bir paket halinde mühürler.'],
['POST','/api/blockchain/verify','Seçili paketin yeniden hesaplanan özetini denetler.'],
['GET','/api/blockchain/logs','Paket ve kritik komut geçmişini getirir.']],[2,6.7,7.3])
sub('Bir komutun izlenmesi')
para('Bir sakin salon klimasını açtığında istemci living_ac kimliğini ve hedef durumu gönderir. Yetki onaylanırsa servis cihazı günceller ve oda gücünü yeniden hesaplar. DEVICE_CHANGED olayı ilgili cihazın yeni durumunu taşır. Sonraki SENSOR_UPDATE ile odanın yeni ölçümleri yayınlanır. Böylece klima kartının açık görünmesi ile sıcaklık değişiminin izlenmesi iki ayrı olaya dayanır.')
para('Arka uca bağlanılamadığında arayüz yerel önizleme kipine geçebilir. Bu kipte sahne hareketli kalabildiğinden yalnızca ekrandaki hareket bağlantı kanıtı sayılmamıştır. Ekran görüntüleri alınırken canlı bağlantı göstergesi kontrol edilmiş ve mühürleme, değişiklik ve doğrulama çağrılarının sunucudan yanıt aldığı görülmüştür.')
page('3.9 Veritabanı ve işlem geçmişi')
para('Uygulamada bir cihazın şimdiki durumunu öğrenmek ile geçmişte neden durum değiştirdiğini araştırmak farklı sorgular gerektirir. SQLite içinde bu iki gereksinim için güncellenen durum kayıtları ve zaman sıralı olay kayıtları ayrı tutulur. Örneğin priz şu anda kapalı olabilir. Kapanma nedenini araştırmak için kritik komut kaydı ve oda uyarısı da incelenir.')
table('Tablo 11. Yerel kayıtların işlevleri ve ilişkilendirme alanları',['Tablo','Ayırt edici alanlar','Yanıtladığı soru'],[
['devices','id, room_id, state, value','Cihaz hangi odada ve şu an hangi durumda?'],
['sensor_readings','id, room_id, recorded_at, batch_id','Bir ölçüm hangi zaman ve pakete ait?'],
['batches','batch_id, record_count, sha256_hash, tx_hash','Hangi veri grubu hangi işlemle mühürlendi?'],
['critical_commands','device_id, action, source, role, tx_hash','Kritik bir eylemi hangi kaynak başlattı?'],
['alerts','alert_id, room_id, severity, active','Hangi odada etkin uyarı bulunuyor?']],[4,5.4,6.6])
sub('Bir paketin yaşam döngüsü')
para('Yeni ölçümün paket alanı başlangıçta boştur. Mühürleme sırasında bekleyen kayıtlar seçilir, özet hesaplanır ve akıllı sözleşme çağrılır. Yerel paket kaydında işlem kimliği ve gas bilgisi de saklanır. Bir pakete bağlı satırlar aynı numara üzerinden sorgulanabilir. Bu ayrım sayesinde denetim sırasında son ölçüm yerine belirli bir geçmiş grup seçilebilir.')
para('Gösterim amacıyla değiştirilen sıcaklık önce ayrı bir alana alınır. Böylece sınıf içindeki deney tekrarlanabilir. Bu kolaylık normal bir yedekleme sistemi değildir. Veritabanı bütünüyle kaybolursa yalnızca zincirdeki özete bakarak ölçüm dizisini geri oluşturmak mümkün olmaz.')
para('Gömülü Hardhat ağı yeni oturumda yeniden kurulur. Dosya tabanlı SQLite geçmişinin daha uzun süre saklanabildiği dikkate alınarak deneylerde her çalıştırma için yeni bir bellek veritabanı ve yeni bir sözleşme kullanılmıştır.')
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
para('Tablo 12’deki iki sütun aynı yerel ağdaki deneyden gelir. Hidayat ve arkadaşlarının [1] uygulaması karşılaştırma yöntemine esin vermiştir. Yüzdelerin paydasında o yayındaki tek işlem değeri kullanılmamıştır.')
gas=json.loads((base.parent/'blockchain/benchmark-results.json').read_text())['scenarios']
def tr(x):return f'{x:,}'.replace(',','.') if isinstance(x,int) else f'{x:.2f}'.replace('.',',')
table('Tablo 12. Kayıt sayısına göre yerel Hardhat ölçümleri',['Kayıt','Ham toplam (gas)','Özet (gas)','Tasarruf'],[[str(g['recordCount']),tr(g['baselineGas']),tr(g['hybridGas']),'%'+tr(g['savingsPercent'])] for g in gas],[2.5,5,4.5,4])
fig('fig04_gas_comparison','Şekil 6. Aynı sözleşmede ham kayıt ve paket yazma maliyeti. Soldaki eksen logaritmiktir.')
para('20 kaydın ayrı ayrı yazılması 1.999.940 gas tüketti. Tek özet için 49.209 gas harcandı. 100 kayıtta özet maliyeti yine 49.209 gas olurken ham toplam 9.999.700 gas değerine ulaştı. Ölçülen özet maliyeti 49.197–49.209 gas aralığındadır. Bu sonuç zincir dışı depolama, hesaplama veya parasal ağ ücretlerini içermez.')
para('Ayrı bir servis deneyinde ilk paket 68, izleyen dört paket 20’şer kayıt içerdi. Mühürleme süreleri sırasıyla 7,30, 4,18, 4,72, 5,32 ve 4,62 ms oldu. Beş isteğin ortalaması 5,23 ms’dir. Bu değere paketin dolmasını bekleme süresi dâhil değildir.')
page('4.5 Yanıt süreleri ve kaynak kullanımı')
para('Yerel deneyde 12 turda toplam 60 cihaz kontrol isteği gönderildi. HTTP süresi isteğin yanıtına kadar, WebSocket süresi ise komutun başlatılmasından değişiklik bildiriminin yerel istemciye ulaşmasına kadar ölçüldü. İki ölçüm aynı komutu farklı noktalarda gözlemlediği için süreler toplanmaz.')
m=json.loads((base/'experimental-metrics.json').read_text(encoding='utf8'))
table('Tablo 13. Beşer komutluk turlarda süreç belleği ve ortalama gecikmeler',['Tur','RSS (MiB)','V8 (MiB)','HTTP (ms)','WebSocket (ms)'],[[str(x['sample'])]+[tr(float(x[k])) for k in ('rssMb','heapUsedMb','avgControlLatencyMs','avgWsLatencyMs')] for x in m['resourceProfile12Samples']['samples']]+[['Ortalama','132,18','38,51','4,49','3,75']],[2.5,3,3,3.5,4])
para('HTTP süreleri 2,21–34,11 ms arasında değişti. İsteklerin 95. yüzdelik değeri 5,99 ms oldu. İlk turdaki 9,83 ms ortalama sonraki turlardan yüksekti. En uzun tek isteğin 34,11 ms sürmesi, ortalamanın tek başına bütün gecikmeleri açıklamadığını gösterir.')
para('Ölçüm betiği, yerel istemci ve gömülü ağ aynı Node.js sürecinde çalıştı. Bu sürecin ortalama yerleşik belleği (RSS) 132,18 MiB, işlemci süresinin geçen süreye oranı ortalama %18,08 oldu. Bu ölçümlerin kapsamı [1]’deki VMware sanal makinesinden farklıdır. Bu nedenle iki sistem arasında bir bellek tasarrufu yüzdesi hesaplanmadı.')
page('4.6 Veri bütünlüğü ve erişim kararları')
fig('audit','Şekil 7. Yerel test oturumunda bir kayıt değiştirildikten sonra görülen TAMPERED uyarısı.')
para('Ölçüm betiğinde 5 numaralı paket önce 4,28 ms’de doğrulandı. Bir ölçüm değiştirildikten sonra doğrulama 3,57 ms’de uyuşmazlık bildirdi. Kayıt geri yüklendiğinde 3,11 ms’de yeniden VERIFIED sonucu alındı. Şekil 7 aynı akışın ayrı bir arayüz oturumunda tekrarlanmasını gösterir.')
table('Tablo 14. Beklenen ve gözlenen HTTP erişim kararları',['Rol','Cihaz','Beklenen','Gözlenen','Süre (ms)'],[[x['role'],{'living_light':'Salon ışığı','living_ac':'Salon kliması','entrance_lock':'Giriş kilidi'}[x['deviceId']],x['expectedStatus'],x['actualStatus'],tr(x['latencyMs'])] for x in m['rbacSecurityMatrix']['cases']],[3,4,3,3,3])
para('200 kodu izin verilen, 403 kodu reddedilen isteği gösterir. Altı karar da beklenenle eşleşti. Bu örneklem bütün cihaz ve rol birleşimlerini kapsamaz.')
ext=json.loads((base/'extended-results.json').read_text())
matched=json.loads((base/'matched-gas.json').read_text())
from statistics import median
page('4.7 Ek deneyin tasarımı ve tekrar koşulları')
para('İlk deneylerde altı örnek erişim isteği ve bir kayıt değişikliği incelenmişti. Bu sonuçların yalnızca seçilen örneklere bağlı olup olmadığını değerlendirmek için ikinci bir deney dizisi çalıştırıldı. İlk ölçümlerin çıktıları korundu. Ek deneyler aynı kaynak koduyla, başlangıçta boş bir veritabanı üzerinde yürütüldü.')
table('Tablo 15. Ek deneylerde değiştirilen ve gözlenen değişkenler',['Deney','Değiştirilen koşul','Gözlenen sonuç'],[
['Cihaz erişimi','3 rol × 8 cihaz','HTTP kodu ve cihazın son durumu'],
['Evden çıkış','Aynı başlangıçta üç rol','İşlem gören cihazlar ve kilit durumu'],
['Klima ve ışık','Yedişer sayısal girdi','Kaydedilen değer ve salon gücü'],
['Duman olayı','İki başlangıç durumu × iki tetikleme','Priz durumu, etkin alarm ve kritik kayıt sayısı'],
['Veri bütünlüğü','5 boyut × 3 tekrar × 3 durum','45 doğrulama sonucu ve yanıt süresi'],
['Zincir maliyeti','6 boyut × 3 yazma yolu','İşlem makbuzlarında tüketilen toplam gas']],[4.1,5.3,6.6])
sub('Deneyin yeniden çalıştırılması')
para('Uygulama paketindeki ilk kurulum tamamlandıktan sonra backend klasöründe “node scripts/courseExperiments.js” çalıştırılır. Betik sunucuyu yalnızca yerel makinede geçici bir bağlantı noktasında açar. Zamanlayıcı durdurulduğu için sensör turları betik tarafından başlatılır. Sonuçlar report/extended-results.json dosyasına yazılır.')
para('Ayrı maliyet deneyi blockchain klasöründe “node scripts/matchedGas.js” ile çalıştırılır. Çıktı report/matched-gas.json dosyasındadır. Her yöntem için yeni sözleşme kurulur. Kurulum işlemlerinin gas maliyeti yazma maliyetlerine katılmaz. Süreler bilgisayardaki yüke bağlı değişebildiği için tekrar karşılaştırmasında öncelikle kararlar ve durumlar incelenmelidir.')
page('4.8 Tüm cihazlarda rol denetimi')
para('Her isteğin öncesinde cihazın sunucudaki durumu okundu. Açık cihaza kapatma, kapalı cihaza açma komutu gönderildi. Kilitte karşıt kilit durumuna geçiş istendi. Her isteğin ardından durum tekrar okundu. Böylece yalnızca bir başarı yanıtı almakla yetinilmedi. İzin verilen işlemin cihazı değiştirmesi, reddedilen işlemin ise durumu koruması beklendi.')
matrix={(r['id'],r['role']):r for r in ext['roles']}
roles=['GUEST','RESIDENT','ADMIN']
assert len(matrix)==24 and all((r['before']!=r['after'])==(r['status']==200) for r in matrix.values())
table('Tablo 16. Ek deneyde 24 komutun ölçülen HTTP yanıt kodları',['Cihaz','Misafir','Sakin','Yönetici'],[[name]+[matrix[v['id'],role]['status'] for role in roles] for name,v in zip(names,cfg['devices'])]+[['İzin verilen toplam']+[sum(x['status']==200 and x['role']==r for x in matrix.values()) for r in roles]],[6.4,3.2,3.2,3.2])
para('Misafir dört aydınlatma cihazına, sakin iki klima ve mutfak prizi de dâhil olmak üzere yedi cihaza, yönetici ise sekiz cihazın tümüne erişti. Toplam 19 komut uygulandı. Beş ret yanıtının ardından hedef cihazın durumu değişmedi. İlk altı örnek bu kapsamın içinde yer aldığı için iki tablo bağımsız 30 farklı yetki kuralı olarak sayılmamalıdır.')
sub('Beklenen karar nasıl belirlendi?')
para('Beklenti, yapılandırmadaki en düşük rol ile isteği gönderen rolün sıralaması karşılaştırılarak hesaplandı. Bu sınama, uygulamanın tanımlanan politikayla tutarlılığını gösterir. Örneğin her misafirin yatak odası ışığına erişebilmesinin uygun olup olmadığı ayrı bir kullanıcı tercihidir. Daha ayrıntılı bir ev politikasında rolün yanında oda ve kullanım saati de dikkate alınabilir.')
page('4.9 Evden çıkış sahnesinin rol bazında incelenmesi')
para('Bir sahne aynı anda birden çok cihazı hedefler. Bütün roller için karşılaştırılabilir bir başlangıç sağlamak amacıyla her denemeden önce dört ışık, iki klima ve mutfak prizi açıldı. Giriş kilidi açık konuma getirildi. Ardından seçilen rolle yalnızca bir kez AWAY_MODE komutu gönderildi.')
table('Tablo 17. Aynı başlangıçtan sonra evden çıkış komutunun etkisi',['Rol','İşlem gören cihaz','Açık kalan yük','Son kilit durumu'],[[label,r['count'],len(r['on']),'Kilitli' if r['locked'] else 'Kilitlenmedi'] for label,r in zip(['Misafir','Sakin','Yönetici'],ext['scenes'])],[3.6,4.2,3.8,4.4])
sub('Aynı komut neden farklı sonuç verdi?')
para('Misafir için yalnızca aydınlatmalar kapandı. Salon ve yatak odası klimaları ile mutfak prizi açık kaldı. Sakin, enerji çeken yedi cihazın tamamını kapatabildi. Buna karşın giriş kilidini değiştirme yetkisi bulunmadığından kilit açık kaldı. Yönetici denemesinde yedi cihazın kapanmasına ek olarak giriş kilidi de kapatıldı.')
para('Tek cihaz deneyiyle sahne deneyi arasında önemli bir fark vardır. Sakin doğrudan kilide komut verdiğinde 403 yanıtı alır. Aynı kişi evden çıkış sahnesini çalıştırdığında uygulama izin verilen cihazları günceller ve kilidi atlar. Bu nedenle sahne isteğinin başarıyla tamamlanması evin kilitlendiğini tek başına göstermez.')
sub('Arayüz açısından sonuç')
para('Sakin rolünde işlem sonrasında “7 cihaz kapatıldı. Giriş kapısı kilitlenmedi.” biçiminde bir özet sunulması önerilir. Misafir için açık kalan cihazların sayısı gösterilebilir. Bu öneri deney sırasında gözlenen sonuçtan türetilmiştir. Kullanıcıların böyle bir mesajı nasıl yorumlayacağı ayrıca sınanmalıdır.')
para('Deney, kilit başlangıçta açıkken yürütüldü. Kilidin zaten kapalı olduğu bir oturumda aynı sayıda değişiklik yapılması beklenmez. Ölçülen işlem sayıları bu başlangıç durumuna özgüdür.')
page('4.10 Aydınlatma ve klima modelinin sınır değerleri')
para('Salon klimasına yedi farklı hedef sıcaklık gönderildi. Her komuttan sonra sunucunun kaydettiği değer ve salonun hesaplanan gücü okundu. Ardından klima kapatılarak aynı odada yedi aydınlatma ayarı denendi. İki deneyde de otomatik sensör turu durduruldu. Böylece odadaki başka bir güncellemenin ölçüme karışması önlendi.')
table('Tablo 18. Klima hedefi ve ışık parlaklığı için ayrı deneyler',['Klima isteği (°C)','Kayıt (°C)','Oda (W)','Işık isteği (%)','Kayıt (%)','Oda (W)'],[[a[0],a[1],tr(a[2]),l[0],l[1],str(l[2]).replace('.',',')] for a,l in zip(ext['ac'],ext['lights'])],[3.1,2.5,2.4,3.1,2.4,2.5])
sub('Sıcaklık komutunun yorumu')
para('12 °C isteği 16 °C, 35 °C isteği 30 °C olarak kaydedildi. Aradaki beş hedef olduğu gibi kabul edildi. Klima açıkken tüm satırlarda 1.210 W görüldü. Bunun 1.200 W’ı klimadan, 10 W’ı sabit oda yükünden kaynaklanır. Modelde kompresörün kısmi yükte çalışması bulunmadığı için sıcaklık hedefini değiştirmek anlık gücü değiştirmedi.')
sub('Düşük parlaklıkta gözlenen eşitlik')
para('Işık kapalıyken yalnızca 10 W bekleme yükü kaldı. %5 ile %10 komutlarında kaydedilen değerler farklı olmasına rağmen her iki durumda da 12,4 W hesaplandı. Güç hesabı, açık ışık için çarpanı en az 0,10 kabul eder. Bu nedenle 24 W nominal yükün en az 2,4 W’ı hesaba girer.')
para('Bu bulgu, arayüzde daha küçük bir parlaklık seçmenin her adımda daha düşük güç üretmediğini gösterir. Sıfır satırı ise ışığın kapatıldığı deneydir. Açık bir lambaya sıfır parlaklık gönderme davranışı bu satırdan çıkarılamaz.')
page('4.11 Duman uyarısının tekrarlanması')
para('Tek bir alarmda prizin kapandığını görmek, aynı sinyal sürdüğünde sistemin nasıl davrandığını açıklamaz. İki başlangıç durumu denendi. İlkinde mutfak prizi açık, ikincisinde kapalıydı. Her durumda arka arkaya iki kez 420 ppm duman olayı gönderildi. İki başlangıç durumu arasında gösterim uyarıları temizlendi.')
table('Tablo 19. Aynı odada ardışık duman olaylarından sonra okunan durum',['Başlangıç','Olay sırası','Son durum','Etkin kritik uyarı','Kritik kayıt toplamı'],[['Açık' if a else 'Kapalı',b,'Açık' if c else 'Kapalı',d0,e0] for a,b,c,d0,e0 in ext['smoke']],[3.2,2.7,3,3.5,3.6])
para('İlk durumda çalışan priz ilk olayda kapandı. İkinci olaya gelindiğinde priz zaten kapalıydı. İkinci deneyin her iki adımında da kapalı kaldı. Dört gözlemin tamamında etkin kritik uyarı sayısı bir olarak okundu. Aynı oda için mevcut etkin uyarı, ikinci olayda çoğaltılmadı.')
sub('Olay sayısı ile komut sayısının ayrılması')
para('Tablonun son sütunu aynı test oturumunun o ana kadarki kritik komutlarını içerir. Önceki kilit komutları da bu sayıya dâhildir. İlk duman olayından sonra toplam altı kayıt vardı. Takip eden üç olay sonunda sayı yine altıydı. Bu gözlem, kapalı prize ek kapatma komutu kaydedilmemesiyle uyumludur. Altı farklı duman olayı gerçekleştiği anlamına gelmez.')
para('Kurala göre yalnızca olayın oluştuğu odadaki çalışan prizler hedeflenir. Tetikleme değerinin ilk ölçümden önce ve sonra aynı kalması, birbirinden farklı duman düzeylerinin sınandığı anlamına gelmez. Bu deney eşik çevresindeki duyarlılığı veya gerçek bir algılayıcının yanlış alarm olasılığını ölçmez.')
para('İzleyen bir donanım deneyinde komutun yazılıma ulaşma zamanı ile rölenin fiziksel olarak açıldığı an ayrı kaydedilmelidir. Bu iki zamanın farkı, yazılımdaki durum değişikliği ile elektriksel tepki arasındaki süreyi verir.')
page('4.12 Farklı paket boyutlarında bütünlük denetimi')
para('Her paket boyutunda üç yeni paket hazırlandı. Her paket önce olduğu gibi doğrulandı. Daha sonra ilk satırdaki sıcaklık 14,5 °C artırıldı, doğrulama tekrarlandı ve özgün değer geri yüklendi. Son kontrolde aynı paket numarası kullanıldı. Önceki duman olaylarından kalan satırlar ayrı bir pakete alınarak ölçüm dışında tutuldu.')
batches=ext['batches']
assert len(batches)==15
def ms(v):return f'{v:.3f}'.replace('.',',')
table('Tablo 20. Üç tekrardaki ortanca doğrulama süreleri (ms)',['Kayıt','Paket numaraları','İlk kontrol','Değiştirilmiş','Geri yüklenmiş'],[[n,str(g[0]['batchId'])+'–'+str(g[-1]['batchId'])]+[ms(median(r[k] for r in g)) for k in ['clean','changed','restored']] for n in [4,8,20,40,100] for g in [[r for r in batches if r['size']==n]]],[2.1,3.6,3,3.6,3.7])
para('Toplam 15 paketin tamamında ilk ve son kontroller VERIFIED, aradaki kontrol TAMPERED sonucunu verdi. Böylece 45 durum denetiminin tamamı beklenen sırayla sonuçlandı. Her çağrıda süre yerel HTTP isteği başlamadan hemen önce başlatıldı ve yanıt gövdesi okunduktan sonra durduruldu. Süreye satırın değiştirilmesi veya geri yüklenmesi dâhil değildir.')
sub('Ölçümlerdeki değişkenlik')
para('Her koşulda yalnızca üç ölçüm bulunduğu için sıralandığında ortada kalan değer raporlandı. Değiştirilmiş pakette 20 kayıtlık grubun ortanca süresi 8 kayıtlık grubunkinden düşüktü. Bu bulgu, daha büyük paketlerin daha hızlı doğrulanacağı biçiminde yorumlanamaz. Yerel servis çağrısının süre değişkenliği de sonuca yansır.')
para('Bu deney bir paket içindeki tek bir sıcaklık alanına uygulanan değişiklikle sınırlıdır. Birden çok satırın kaybı, saat uyuşmazlığı ve farklı sensörlerin ölçüm hataları ayrı durumlar gerektirir. Her tekrara ait süreler uygulama paketindeki ham sonuç dosyasındadır.')
page('4.13 Tek işlemde ham veri saklama ile karşılaştırma')
para('İlk karşılaştırmada işlem sayısı ve zincire yazılan içerik birlikte değişti. Maliyetin ne kadarının yalnızca paketlemeden geldiğini ayırmak için üçüncü bir yol eklendi. Aynı ölçüm dizisi önce ayrı metinler, sonra tek bir JSON dizisi ve son olarak bu JSON dizisinin özeti biçiminde yazıldı. Her yöntem yeni bir sözleşmeyle başladı.')
table('Tablo 21. Aynı mesajlardan elde edilen üç yazma biçimi ve gas maliyetleri',['Kayıt','JSON (bayt)','Ayrı yazım','Tek JSON','Özet','JSON’a göre kazanç'],[[r['n'],tr(r['bytes']),tr(r['raw']),tr(r['group']),tr(r['digest']),'%'+tr(r['savingVsGroup'])] for r in matched],[1.7,2.5,3.1,3,2.5,3.2])
para('20 ölçüm için ayrı işlemler 2.017.100 gas tüketti. Tek JSON yazıldığında maliyet 737.004 gas değerine indi. Yalnızca paketleme ile sağlanan azalma %63,46 oldu. Aynı JSON dizisi yerine 32 baytlık özet yazıldığında 49.209 gas harcandı. Bu son adım, tek JSON işlemi temel alındığında %93,32 ek azalma sağladı. İki oranın paydaları farklıdır ve yüzdeler toplanamaz.')
sub('İki deneyin sonuçları neden farklı?')
para('İlk deneyde paket büyüklükleri aynı sözleşme üzerinde sırayla çalıştırılmış ve değişken sensör değerleri kullanılmıştı. Ek deney sabit değerlerle oluşturulan mesajları her boyutta yeni bir sözleşmeyle sınar. Bu nedenle 20 kayıtlık ham toplamlar aynı değildir. Birinci deneyin %97,54 sonucu kendi ham yazımına, ikinci deneyin %93,32 sonucu tek JSON yazımına aittir.')
para('Tek JSON seçeneği ölçüm içeriğini zincirde tutar. Özet seçeneğinde aynı içeriğin geri okunabilmesi yerel depolamaya bağlıdır. Düşük işlem maliyeti, iki seçeneğin aynı saklama özelliklerine sahip olduğu anlamına gelmez.')
page('4.14 Doğrulama ölçümlerinin dağılımı')
para('Tablo 22, Tablo 20’deki ortanca değerlerin hesaplanmasında kullanılan tekil ölçümleri gösterir. Her satır ayrı bir pakettir. Aynı satırdaki süreler aynı kayıtlara ait olduğu için paket içindeki üç kontrol karşılaştırılabilir.')
table('Tablo 22. Bütünlük deneyinin paket bazındaki süreleri (ms)',['Paket','Kayıt','Tekrar','İlk kontrol','Değişiklik','Geri yükleme'],[[r['batchId'],r['size'],r['repeat']]+[ms(r[k]) for k in ['clean','changed','restored']] for r in batches],[2,2,2,3.1,3.2,3.7])
para('Örneğin 20 kayıtlık paketlerde değiştirilmiş veri kontrolünün süreleri sıralandığında ortada kalan değer '+ms(median(r['changed'] for r in batches if r['size']==20))+' ms’dir. Paket numarası 1, önceki senaryolarda biriken kayıtları ayırmak için kullanıldığından ölçüm dizisi 2 ile başlar.')
para('Her satırda sıralama sabit tutuldu. Bu nedenle ilk kontrol ile son kontrol arasındaki fark üzerinde önbellek veya işlem sırasının etkisi olabilir. Bu tablodan değişiklik içeren kayıtların her zaman daha hızlı ya da daha yavaş doğrulandığı sonucu çıkarılamaz.')
page('5. SONUÇLAR',True)
sub('5.1 İyileştirmenin değerlendirilmesi')
para('Yerel deneyde bir kayıt grubunun tek özetle temsil edilmesi, 20 ölçüm için zincirdeki yazma maliyetini %97,54 azalttı. Değiştirilen paket doğrulamada saptandı. Böylece ölçümlerin tamamını sözleşmeye yazmadan kayıt geçmişini denetlemek mümkün oldu. Bu tercihin karşılığında ham verilerin saklanması ve yedeklenmesi evdeki servisin sorumluluğunda kaldı.')
para('100 kayıtlık seçenek en yüksek oransal tasarrufu sağladı. Ancak varsayılan üretim hızında 100 kayıt yaklaşık 50 saniyede, 20 kayıt yaklaşık 10 saniyede toplanır. Daha kısa doğrulama bekleme süresi için prototipte 20 kayıtlık eşik tercih edilmiştir.')
para('Ek deneyde ham kayıtlar tek işlemde birleştirildiğinde bile özet yazımı %93,32 daha az gas gerektirdi. Beş paket boyutunda toplam 15 değişiklik saptandı. Erişim deneyinde 24 cihaz ve rol eşleşmesi beklenen sonucu verdi. Buna karşılık evden çıkış sahnesinde bir sakinin kapıyı kilitleyememesi, sonuç ekranında açık kalan cihazların ayrıca gösterilmesi gerektiğini ortaya koydu.')
sub('5.2 Dijital dönüşüm açısından değerlendirme')
para('Mutfak senaryosunda simülatör 420 ppm değeri ürettiğinde 300 ppm eşiği aşıldı. Sistem uyarı oluşturdu ve sanal prizi kapattı. Test isteği 5,66 ms sürdü. Bu süre yazılımın karar ve durum güncelleme süresidir. Fiziksel bir rölenin tepki süresi ölçülmedi.')
para('Bu örnekte ölçüm, karar ve uygulama aynı süreçte birleşir. Ev sakini farklı cihaz ekranlarını tek tek kontrol etmek yerine ev modelinden sonucu izleyebilir. Benzer biçimde aydınlatma kuralı gereksiz açık kalma süresini azaltmayı hedefler. Enerji tüketiminde fiilî tasarruf ölçülmemiştir.')
sub('5.3 Sınırlılıklar ve gelecek çalışmalar')
para('Arayüzde rol kullanıcı tarafından seçilir. Sunucu bu rolü esas aldığı için mevcut deney erişim kurallarını sınar, kişinin kimliğini doğrulamaz. Gerçek kurulumda rolün doğrulanmış bir kullanıcı hesabından alınması, hesapların sözleşme adreslerine bağlanması ve gösterim amaçlı veri değiştirme işlevlerinin kapatılması gerekir.')
para('Sonraki deneyde fiziksel sensörler ile tarayıcılar farklı cihazlarda çalıştırılabilir. El hareketi ve sesli komut için aynı görevlerin tamamlanma süresi, başarısız deneme sayısı ve yanlış tetikleme oranı ölçülebilir. Yerel Hardhat süreleri genel ağ onay sürelerine genellenemez.')
page('6. KAYNAKLAR',True)
import html
records={item['id']:item for item in json.loads((base/'crossref-course.json').read_text(encoding='utf-8-sig'))}
def initials(a):
 return ' '.join('-'.join(piece[0]+'.' for piece in tok.split('-') if piece) for tok in a['given'].split())+' '+a['family']
for n,i in enumerate([1,5,3,18,13,21,23,25,28,29,2,4,9,6,8,7,15,11,14,16,12,17,19,20,24,26,27,22],1):
 if n in (10,20):
  page('Kaynaklar  /  '+str(n)+'–'+('19' if n==10 else '28'))
 if i==28:
  author='F. Zhang et al.'
  title='MediaPipe Hands: On-device Real-time Hand Tracking'
  venue='arXiv:2006.10214, 2020'
  doi='10.48550/arXiv.2006.10214'
 else:
  a=records[i];names0=[initials(x) for x in a['author']]
  author=names0[0]+' et al.' if len(names0)>5 else ', '.join(names0[:-1])+' and '+names0[-1] if len(names0)>1 else names0[0]
  title=html.unescape(a['title']).strip().rstrip('.')
  venue=html.unescape(a['venue'])
  if i==17:venue='Engineering Proceedings, vol. 20, no. 1'
  if i==14:venue='in '+venue
  if a['volume']:venue+=', vol. '+str(a['volume'])
  if a['issue']:venue+=', no. '+str(a['issue'])
  pp=str(a['page']).replace('-','–')
  venue+=(', pp. ' if '–' in pp else ', Art. ')+pp+', '+str(a['year'])
  doi=a['doi']
 p=d.add_paragraph()
 f=p.paragraph_format;f.keep_together=True;f.left_indent=Cm(.85);f.first_line_indent=Cm(-.85);f.space_after=Pt(11);f.line_spacing=1.18
 p.add_run(f'[{n}]  ').bold=True
 p.add_run(f'{author}, “{title},” ')
 p.add_run(venue).italic=True
 p.add_run('. doi: '+doi+'.').font.color.rgb=NAVY
 for r in p.runs:r.font.size=Pt(11)
for p in d.paragraphs[:7]:
 p.paragraph_format.space_after=Pt(16)
 p.paragraph_format.line_spacing=1.2
for p in d.paragraphs:
 if re.match(r'^[1-6]\. [A-ZÖÜŞİÇĞ]',p.text):p.style='Heading 1'
 elif re.match(r'^[1-6]\.\d ',p.text):p.style='Heading 2'
for rel in list(d.part.rels.values()):
 if rel.reltype.endswith('/image') and ('r:embed="'+rel.rId+'"') not in d._element.xml:d.part.drop_rel(rel.rId)
dest=base/'Akilli_Ev_Genisletilmis_Rapor_v2.docx'
d.save(dest)
d=Document(dest)
text='\n'.join(p.text for p in d.paragraphs)
before,after=text.split('6. KAYNAKLAR')
assert set(re.findall(r'\[(\d+)\]',before.split('2. GİRİŞ')[1].split('3. ÖNERİLEN')[0]))==set(re.findall(r'\[(\d+)\]',after))==set(map(str,range(1,29)))
assert len(d.inline_shapes)==7
print(len(d.paragraphs),len(d.tables),len(d.inline_shapes),text[:370])
