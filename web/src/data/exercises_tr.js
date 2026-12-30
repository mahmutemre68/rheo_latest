// Turkish texts for lesson questions, keyed by the exact English text.
// If an English text changes, its entry stops matching and the learner sees the new English
// instead of a stale translation; scripts/test-exercise-locale.mjs then names the missing entry.
// Code, printed values and error messages stay as Python shows them.
export const exerciseTexts = {
    // ── Step 1 ──
    "After the loop ends, what is in `count`?":
        "Döngü bitince `count` içinde ne var?",
    "Write down what i is on each pass, then tick the even ones.":
        "Her turda i'nin değerini yaz, sonra çift olanları işaretle.",
    "range(5) hands out 0, 1, 2, 3, 4 — five values, and three of them are even (0, 2, 4). The usual slip is forgetting that 0 counts as even, which lands you on 2.":
        "range(5) sırayla 0, 1, 2, 3, 4 verir. Bu beş değerin üçü çift: 0, 2, 4. En sık hata, 0'ın da çift olduğunu unutup 2 demek.",
    "Which snippet actually totals the items in the cart?":
        "Sepetteki ürünleri gerçekten hangisi topluyor?",
    "🛒 3 apples, 2 oranges, 1 banana. You want 6, not 3.":
        "🛒 3 elma, 2 portakal, 1 muz. Cevap 3 değil, 6 olmalı.",
    "The wrong ones run fine and still give the wrong number. Which one answers \"how many items\", not \"how many kinds\"?":
        "Yanlışların hiçbiri çökmez, yalnızca yanlış sayı verir. Hangisi \"kaç çeşit\" değil, \"kaç adet\" sorusunu yanıtlıyor?",
    "sum() adds the quantities and gives 6. len() gives 3 — the number of product kinds, not the number of items. Reaching for len() when you meant sum() is one of the most common bugs in real cart code, and nothing crashes to warn you.":
        "sum() miktarları toplar ve 6 verir. len() ise 3 verir: bu, adet değil çeşit sayısıdır. sum() yerine len() yazmak kolay yapılan bir hatadır, çünkü program çökmez ve seni uyarmaz.",
    "Sum the list":
        "Listeyi topla",
    "Length of the list":
        "Listenin uzunluğu",
    "Length of a string":
        "Metnin uzunluğu",
    "Biggest quantity":
        "En büyük miktar",
    "Match each idea to what it means":
        "Her kavramı anlamıyla eşleştir",
    "Start with the two that name a kind of data by what it looks like, then the one that can only be one of two things.":
        "Önce görünüşünden tanınan veri türlerini bul, sonra yalnızca iki değer alabileni.",
    "A variable is a name pointing at a value; the other three are kinds of value it can point at. Almost everything you write early on is one of these four.":
        "Değişken, bir değeri gösteren isimdir. Diğer üçü, gösterebileceği değer türleridir. Başlangıçta yazdığın kodların neredeyse tamamında bu dördü vardır.",
    "Variable":
        "Değişken",
    "String":
        "String (metin)",
    "Integer":
        "Integer (tam sayı)",
    "Boolean":
        "Boolean (mantıksal)",
    "Stores a value":
        "Bir değer tutar",
    "Text data":
        "Yazı verisi",
    "Whole number":
        "Kesirsiz sayı",
    "True or False":
        "True ya da False",
    "`//` and `%` on the same numbers — what prints?":
        "Aynı sayılarda `//` ve `%`: ekrana ne yazılır?",
    "One operator keeps the whole part and drops the rest. The other keeps only the rest.":
        "İşleçlerden biri tam kısmı tutar, kalanı atar. Diğeri yalnızca kalanı tutar.",
    "// is floor division: 7 ÷ 2 is 3.5, and the remainder is thrown away, leaving 3. % keeps only what was thrown away — the 1. Plain / would have given 3.5, which is exactly what the other options are testing.":
        "// tam bölmedir: 7 ÷ 2 = 3,5 olur, kesir kısmı atılır ve 3 kalır. % ise bölmeden kalanı verir: 1. Düz / kullansaydık 3.5 çıkardı; diğer şıklar tam bunu sınıyor.",
    "Swap two variables without a temporary":
        "İki değişkeni geçici değişken kullanmadan yer değiştir",
    "Step through a = b; b = a by hand and ask what a holds when the second statement runs.":
        "a = b; b = a satırını elle adım adım izle. İkinci komut çalışırken a'nın içinde ne var?",
    "Python evaluates the whole right side first, building the pair (10, 5), and only then unpacks it — so both original values still exist at the moment of assignment. a = b; b = a fails because after the first statement the old a is already gone and both end up 10.":
        "Python önce sağ tarafın tamamını hesaplar ve (10, 5) ikilisini kurar, sonra dağıtır. Yani atama anında iki eski değer de hâlâ durur. a = b; b = a çalışmaz: ilk komuttan sonra eski a kaybolur, ikisi de 10 olur.",
    "Assemble a BMI calculation":
        "Vücut kitle indeksi (BMI) hesabını sırala",
    "Order the lines so no name is mentioned before the line that creates it.":
        "Satırları öyle diz ki hiçbir isim, onu oluşturan satırdan önce geçmesin.",
    "Nothing can be used before it exists: both measurements have to be bound before the formula, and bmi before it is printed. The spare line multiplies instead of dividing by height squared — it runs perfectly and gives a meaningless number.":
        "Hiçbir şey oluşturulmadan kullanılamaz: önce iki ölçü, sonra formül, en son yazdırma gelir. Fazladan satır boyun karesine bölmek yerine boyla çarpıyor. Sorunsuz çalışır ama anlamsız bir sayı verir.",
    "Two lines change b. Only one of them reaches a — what prints?":
        "İki satır b'yi değiştiriyor ama yalnızca biri a'ya ulaşıyor. Ekrana ne yazılır?",
    "Take the two lines separately: one edits a list, the other changes what b points to.":
        "İki satırı ayrı ayrı düşün: biri listeyi değiştiriyor, diğeri b'nin neyi gösterdiğini.",
    "append mutates the list both names point at, so a sees the 3. b = b + [4] builds a new list and re-points b, leaving a on the old one. Mutation is shared, rebinding is not.":
        "append, iki ismin de gösterdiği listeyi değiştirir; bu yüzden a da 3'ü görür. b = b + [4] ise yeni bir liste kurar ve b'yi ona bağlar, a eski listede kalır. Listedeki değişiklik paylaşılır, yeniden bağlama paylaşılmaz.",
    "Both names start on the same list. What does print show?":
        "İki isim de aynı listeyle başlıyor. print ne gösterir?",
    "Decide whether += builds a new list or edits the existing one.":
        "+= yeni bir liste mi kuruyor, yoksa var olanı mı değiştiriyor?",
    "+= on a list is an in-place extend, so it edits the object x is also holding. Spell it y = y + [2] and y gets a fresh list while x stays [1] — same intent, opposite result.":
        "Listede += var olan listeyi yerinde uzatır, yani x'in de tuttuğu nesneyi değiştirir. y = y + [2] yazsaydın y yeni bir liste alırdı ve x [1] olarak kalırdı. Niyet aynı, sonuç farklı.",
    "No parentheses anywhere. What prints?":
        "Hiç parantez yok. Ekrana ne yazılır?",
    "Resolve the power, then the multiplication, then the addition.":
        "Önce üssü, sonra çarpmayı, en son toplamayı yap.",
    "** binds tightest, giving 4; then * makes 12; then + makes 14. Reading strictly left to right produces 100, and doing + before * gives 20 — both are on the list.":
        "Önce ** yapılır: 2 ** 2 = 4. Sonra çarpma: 12. En son toplama: 14. Soldan sağa okursan 100, toplamayı çarpmadan önce yaparsan 20 bulursun. İkisi de şıklarda var.",
    "Two halves rounded — what prints?":
        "İki buçuklu sayı yuvarlanıyor. Ekrana ne yazılır?",
    "Both values sit exactly halfway. What tie-break does Python use?":
        "İki değer de tam ortada. Python eşitliği nasıl bozuyor?",
    "Python rounds a tie to the nearest even number, so 2.5 goes down and 3.5 goes up. Always rounding halves up would bias a column of sums upward, which is why IEEE-754 picked this rule.":
        "Python tam ortadaki sayıyı en yakın çift sayıya yuvarlar: 2.5 aşağı iner, 3.5 yukarı çıkar. Buçukları hep yukarı yuvarlamak uzun toplamları yukarı kaydırırdı. IEEE-754'ün varsayılan kuralı da budur.",

    // ── Step 2 ──
    "One line stops this file from parsing — which?":
        "Bir satır yüzünden Python bu dosyayı okuyamıyor. Hangisi?",
    "Count opening and closing brackets on each line.":
        "Her satırda açılan ve kapanan parantezleri say.",
    "print(msg never closes its parenthesis, so Python keeps reading the next line hoping to find it. That is why the reported error often points one line lower than the real mistake — always check the line above the one Python blames.":
        "print(msg parantezini kapatmıyor, Python da kapanışı bulmak için sonraki satırı okumaya devam ediyor. Bu yüzden hata bazen asıl yanlışın bir satır altında gösterilir. Python'un gösterdiği satırın bir üstüne de bak.",
    "This security check never runs. Which line is dead?":
        "Bu güvenlik denetimi hiç çalışmıyor. Hangi satır ölü?",
    "🔒 The same shape as Apple's \"goto fail\" SSL bug (2014).":
        "🔒 Apple'ın 2014'teki \"goto fail\" SSL hatasıyla aynı biçim.",
    "Read top to bottom and ask, for each line, whether control can still reach it.":
        "Yukarıdan aşağı oku ve her satır için sor: program buraya hâlâ ulaşabilir mi?",
    "The permission check sits after a return, inside the same block, so it can never execute — nobody's permissions are ever checked. Apple's 2014 goto fail bug was exactly this shape: one stray line made SSL verification unreachable on millions of devices.":
        "İzin denetimi aynı blokta return'den sonra geliyor, bu yüzden hiç çalışamaz: kimsenin izinleri denetlenmez. Apple'ın 2014'teki goto fail hatası da böyleydi. Fazladan tek bir satır, SSL doğrulamasının bir bölümünü ulaşılamaz yapmıştı.",
    "Every caller ends up sharing one cart. Which line causes it?":
        "Bütün çağrılar aynı sepeti paylaşıyor. Buna hangi satır yol açıyor?",
    "🛒 A Python gotcha that reaches production regularly.":
        "🛒 Yayındaki kodlarda sık görülen bir Python tuzağı.",
    "Ask when that empty list is actually created: once, or once per call?":
        "O boş liste ne zaman oluşuyor: bir kez mi, her çağrıda mı?",
    "The default [] is built once, when the function is defined — not on each call. So every caller that omits cart mutates the same list, and one user sees another user's items. The fix is cart=None in the signature, then cart = cart or [] inside.":
        "Varsayılan [] her çağrıda değil, fonksiyon tanımlanırken bir kez oluşur. cart vermeyen herkes aynı listeyi değiştirir ve bir kullanıcı başkasının ürünlerini görür. Çözüm: tanımda cart=None yaz, içeride cart None ise yeni bir liste oluştur.",
    "What is this traceback really telling you?":
        "Bu hata mesajı aslında ne diyor?",
    "What caused this?":
        "Buna ne sebep oldu?",
    "What was the parser still waiting for when it ran out of file?":
        "Dosya bittiğinde Python hâlâ neyi bekliyordu?",
    "EOF means end of file. Python reached the end while still waiting for something to be closed — here the parenthesis after print(message. The caret marks where Python gave up, not where you made the mistake.":
        "EOF, dosya sonu demektir. Python bir şeyin kapanmasını beklerken dosyanın sonuna geldi: burada print(message satırının parantezi. ^ işareti hatayı yaptığın yeri değil, Python'un pes ettiği yeri gösterir.",
    "Missing closing parenthesis":
        "Kapanış parantezi eksik",
    "Undefined variable":
        "Tanımsız değişken",
    "Wrong indentation":
        "Yanlış girinti",
    "Invalid string":
        "Geçersiz metin",
    "Same behaviour, fewest moving parts — which?":
        "Aynı işi en az parçayla hangisi yapıyor?",
    "Which version still works if you later change what x is, and can never leave the variable empty?":
        "İleride x değişirse hangisi yine çalışır ve değişkeni asla boş bırakmaz?",
    "The conditional expression assigns once and cannot leave r unset. Two independent ifs re-test the same value and will silently disagree the day one condition is edited. The third hard-codes 10 and throws the value away instead of storing it.":
        "Koşullu ifade tek atama yapar ve r'yi boş bırakamaz. İki ayrı if aynı değeri iki kez sınar; bir gün yalnızca biri değiştirilirse sessizce çelişirler. Üçüncüsü 10'u koda gömüyor ve sonucu saklamadan atıyor.",
    "Conditional expression":
        "Koşullu ifade",
    "Two separate ifs":
        "İki ayrı if",
    "Branch on the print":
        "Koşul print'in içinde",
    "This crashes at runtime, not at parse time. Where?":
        "Bu kod okunurken değil, çalışırken çöküyor. Nerede?",
    "What type does input() hand back when the user types 25?":
        "Kullanıcı 25 yazınca input() hangi türde değer döndürür?",
    "input() always returns a str, whatever the user types, and Python 3 refuses to order a str against an int — TypeError. Python 2 allowed the comparison, which is why old tutorials still teach this broken pattern. Wrap it: int(input(...)).":
        "Kullanıcı ne yazarsa yazsın input() hep str döndürür. Python 3 bir str ile int'i büyüklük olarak karşılaştırmaz ve TypeError verir. Python 2 buna izin verirdi, eski derslerde bu yüzden hâlâ görürsün. Çözüm: int(input(...)).",
    "A string times a number — what prints?":
        "Bir metin çarpı bir sayı. Ekrana ne yazılır?",
    "Look at the quotes around the 5. Is it a number or text?":
        "5'in etrafındaki tırnaklara bak. Sayı mı, metin mi?",
    "* on a string repeats it, so \"5\" * 3 is \"555\". No error is raised, which is what makes it dangerous — you get plausible-looking output instead of a crash. For 15 you would need int(x) * y.":
        "Metinde * tekrar demektir: \"5\" * 3 sonucu \"555\" olur. Hata çıkmaz, tehlikesi de budur: program çökmez, makul görünen yanlış bir sonuç alırsın. 15 için int(x) * y gerekir.",
    "What type does `/` produce here?":
        "Burada `/` hangi türü üretiyor?",
    "Two things to decide: what / returns, and what type() prints rather than the value.":
        "İki şeye karar ver: / ne döndürür, type() değer yerine ne yazdırır?",
    "In Python 3, / always returns a float — even 10 / 2 gives 5.0, not 5. Use // when you want an int back. Note the question asks for the type, so the answer is a class, not the number 3.33.":
        "Python 3'te iki tam sayıda / her zaman float döndürür: 10 / 2 bile 5 değil, 5.0 verir. int istiyorsan // kullan. Soru türü soruyor, bu yüzden cevap 3.33 sayısı değil, sınıfın adı.",
    "Same operator, two lines apart, two different answers. What prints?":
        "Aynı işleç, iki satır, iki farklı cevap. Ekrana ne yazılır?",
    "🔢 int() is used so each value is genuinely built at runtime.":
        "🔢 Her değer gerçekten çalışma anında oluşsun diye int() kullanıldı.",
    "The cut-off falls between the two lines. What is special about 256?":
        "Sınır bu iki satırın arasında. 256'nın özelliği ne?",
    "CPython pre-creates every int from -5 to 256, so both calls returning 256 hand back the one cached object while the two 257s are separate. is compares identity, which here is an implementation detail — == is the only safe way to compare values. Written as bare literals the compiler would fold all four into shared constants and even 257 would report True.":
        "CPython -5 ile 256 arasındaki sayıları önceden oluşturur. İki 256 aynı hazır nesnedir, iki 257 ise ayrı nesnelerdir. is değere değil kimliğe bakar ve buradaki sonuç Python'un iç ayrıntısıdır. Değer karşılaştırmak için == kullan. Sayıları doğrudan yazsaydın derleyici aynı sabiti paylaştırabilir, 257 de True verebilirdi.",
    "This should strip every even number. One survives — which line is at fault?":
        "Bu kod bütün çift sayıları silmeli ama biri kalıyor. Suç hangi satırda?",
    "Write down the loop index and the list contents after the first removal.":
        "İlk silmeden sonra döngünün sırasını ve listenin hâlini yaz.",
    "The loop advances by index while remove() shifts the tail left, so the item right after a deleted one is never visited — the second 2 slips through. Iterate over a copy (for n in nums[:]) or build a new list with a comprehension.":
        "Döngü sırayla ilerlerken remove() kalanları sola kaydırır. Silinenin hemen ardındaki eleman hiç ziyaret edilmez, ikinci 2 böyle kurtulur. Listenin kopyasında dolaş (for n in nums[:]) ya da yeni bir liste kur.",

    // ── Step 3 ──
    "What does `type(age)` report?":
        "`type(age)` ne gösterir?",
    "Check whether there are quotes around the 3, then check what type() actually prints.":
        "3'ün etrafında tırnak var mı, bak. Sonra type() aslında ne yazdırıyor, onu düşün.",
    "age was bound to 3 with no quotes, so it is an int. type() reports the type of the value, not the name — and it prints the class, not the value, which is why plain 3 is wrong.":
        "age tırnaksız 3'e bağlandı, yani int. type() ismin değil değerin türünü söyler. Değeri değil sınıfı yazdırır, bu yüzden düz 3 yanlış.",
    "Match each type to a value of that type":
        "Her türü o türden bir değerle eşleştir",
    "Look for the tell-tale mark on each value: a decimal point, quotes, a capital T.":
        "Her değerdeki ipucunu ara: nokta, tırnak, büyük T.",
    "The literal tells you the type: no quotes and no dot means int, a dot means float, quotes mean str, and True/False are the only two bools. Python never asks you to declare any of it.":
        "Türü yazılıştan anlarsın: tırnak ve nokta yoksa int, nokta varsa float, tırnak varsa str. bool'un yalnızca iki değeri vardır: True ve False. Python bunları önceden bildirmeni istemez.",
    "The same question asked two ways. What prints?":
        "Aynı soru iki farklı biçimde soruluyor. Ekrana ne yazılır?",
    "Work out what the sum actually is before asking whether it equals 0.3.":
        "0.3'e eşit mi diye sormadan önce toplamın gerçekte ne olduğunu bul.",
    "Neither 0.1 nor 0.2 has an exact binary form, so the sum is 0.30000000000000004 and the first test fails. Rounding to two decimals absorbs the error — which is why float comparisons always carry a tolerance.":
        "0.1 de 0.2 de ikilik sistemde tam yazılamaz. Toplam 0.30000000000000004 çıkar ve ilk sınama False olur. İki basamağa yuvarlamak bu küçük farkı giderir. float karşılaştırırken bu yüzden küçük bir pay bırakılır.",
    "Booleans inside arithmetic. What prints?":
        "Toplama işleminde bool değerler. Ekrana ne yazılır?",
    "Ask what number each bool stands for, then do the addition.":
        "Her bool hangi sayının yerine geçiyor? Sonra topla.",
    "bool is a subclass of int: True is 1 and False is 0, so sum counts the True values and True + True is 2. This is why sum(x > 5 for x in nums) is the idiomatic way to count matches.":
        "bool, int'in bir alt türüdür: True 1, False 0 sayılır. sum, True'ları sayar; True + True de 2 eder. Koşula uyanları saymak için sum(x > 5 for x in nums) yazılmasının nedeni budur.",
    "t is never touched after line 2. What prints?":
        "2. satırdan sonra t'ye hiç dokunulmuyor. Ekrana ne yazılır?",
    "Compare this with the list version — which of the two can += edit in place?":
        "Bunu listeli hâliyle karşılaştır: += hangisini yerinde değiştirebilir?",
    "Strings are immutable, so += cannot edit in place: it builds a new string and re-points s, leaving t on the original. The identical three lines with lists would change t, because there += mutates.":
        "Metinler değiştirilemez. += yeni bir metin kurar ve s'yi ona bağlar, t eski metinde kalır. Aynı satırlar listeyle yazılsaydı t de değişirdi, çünkü listede += yerinde değiştirir.",
    "Match each conversion to what it returns":
        "Her dönüşümü döndürdüğü değerle eşleştir",
    "Watch what each conversion adds or removes: quotes, a .0 — and remember an empty string is the one falsy string.":
        "Her dönüşümün ne ekleyip ne çıkardığına bak: tırnak, .0. Ve unutma: False sayılan tek metin boş metindir.",
    "A conversion returns a new value and leaves the original alone. Watch the last pair: \"\" is False, but the string \"False\" is True — every non-empty string is truthy, whatever it spells.":
        "Dönüşüm yeni bir değer döndürür, aslına dokunmaz. Son çifte dikkat: bool(\"\") False verir ama bool(\"False\") True verir. İçinde ne yazarsa yazsın, boş olmayan her metin True sayılır.",
    "Print the price with exactly two decimals":
        "Fiyatı tam iki ondalık basamakla yazdır",
    "Three things have to line up: the f prefix, the colon, and the dot before the 2.":
        "Üç şey yerinde olmalı: baştaki f, iki nokta ve 2'den önceki nokta.",
    "The format spec follows a colon, and .2f means two digits after the point. Without the f prefix the braces print literally; with :2f (no dot) the 2 is a minimum width, not a precision, so you get 12.345600.":
        "Biçim, iki noktadan sonra yazılır; .2f noktadan sonra iki basamak demektir. Baştaki f olmazsa süslü parantezler olduğu gibi yazılır. :2f yazarsan (noktasız) 2, basamak sayısı değil en az genişlik olur ve 12.345600 çıkar.",
    "Line 3 dies with \"list object is not callable\". Which line caused it?":
        "3. satır \"list object is not callable\" hatasıyla çöküyor. Buna hangi satır yol açtı?",
    "The error is reported on line 3 — ask what line 1 did to the name line 3 needs.":
        "Hata 3. satırda görünüyor. 1. satır, 3. satırın kullandığı isme ne yaptı?",
    "Naming a variable list replaces the builtin for the rest of the program, so by line 3 the constructor is gone and Python tries to call your list. The crash lands two lines from the cause. Same trap with str, dict, sum and type.":
        "Değişkene list adını verirsen Python'un kendi list'i programın geri kalanında örtülür. 3. satırda Python senin listeni fonksiyon gibi çağırmaya çalışır. Çökme, asıl nedenden iki satır sonra görünür. str, dict, sum ve type adlarında da aynı tuzak var.",
    "Which one stores this phone number without losing anything?":
        "Bu telefon numarasını hiçbir şey kaybetmeden hangisi saklar?",
    "📱 Turkish mobiles start with a 0 — and 0532… is not a quantity.":
        "📱 Türkiye'de cep numaraları 0 ile başlar ve 0532… bir miktar değildir.",
    "Ask what arithmetic you would ever do on a phone number, then ask what happens to its first digit.":
        "Telefon numarasıyla hangi hesabı yaparsın? Peki ilk basamağına ne olur?",
    "A phone number is an identifier, not a quantity — you never add two of them. int() drops the leading zero and returns 5321112233, the bare literal is a SyntaxError because Python 3 reserves leading zeros for the 0o octal form, and float() loses the zero as well. Same rule for IBAN, TCKN and postcodes.":
        "Telefon numarası miktar değil, kimliktir; iki numarayı toplamazsın. int() baştaki sıfırı atar ve 5321112233 verir. Sayı olarak yazmak SyntaxError'dır, çünkü Python 3 sıfırla başlayan tam sayıya izin vermez. float() da sıfırı kaybeder. IBAN, TCKN ve posta kodunda da kural aynı.",
    "Keep it as a string":
        "Metin olarak sakla",
    "Convert to int":
        "int'e çevir",
    "Write it as a number":
        "Sayı olarak yaz",
    "Convert to float":
        "float'a çevir",
    "Ask for a name, then greet the person":
        "İsmi sor, sonra kişiyi selamla",
    "Order by dependency first, then look very closely at the two greeting lines.":
        "Önce hangisi hangisine muhtaç, ona göre sırala. Sonra iki selamlama satırına çok yakından bak.",
    "The name must exist before an f-string can read it. The spare line differs only by the missing f prefix, so it prints Hi {name}! literally — nothing crashes, the wrong text just reaches a user.":
        "f-string'in okuyabilmesi için isim önce var olmalı. Fazladan satırın tek farkı baştaki f'nin olmaması: ekrana aynen Hi {name}! yazar. Program çökmez, kullanıcı yalnızca yanlış metni görür.",

    // ── Step 4 ──
    "Match each operator to what it does":
        "Her işleci yaptığı işle eşleştir",
    "The doubled symbols are the tricky ones: one doubled * raises, one doubled / throws the remainder away.":
        "Zor olanlar çift yazılanlar: çift * üs alır, çift / kalanı atar.",
    "Watch the doubles: = assigns while == compares, and / divides while // divides and drops the remainder. Writing = where you meant == is the single most common beginner typo.":
        "Çift yazılanlara dikkat: = atama yapar, == karşılaştırır. / böler, // ise böler ve kalanı atar. == yerine = yazmak yeni başlayanların çok sık yaptığı bir hatadır.",
    "Equals":
        "Eşittir",
    "Not equals":
        "Eşit değildir",
    "Power":
        "Üs alır",
    "Floor divide":
        "Tam bölme",
    "What do `%` and `//` give for 17 and 5?":
        "17 ve 5 için `%` ve `//` ne verir?",
    "Work out 17 ÷ 5 as \"whole part and remainder\", then match them to the operators in the printed order.":
        "17 ÷ 5'i \"tam kısım ve kalan\" olarak hesapla, sonra yazdırma sırasına göre eşleştir.",
    "17 = 5 × 3 + 2. So // gives 3 (how many whole 5s fit) and % gives 2 (what is left over). The order in the print matters: % comes first, so it is 2 then 3 — swapping them is exactly what the \"3 2\" option is checking.":
        "17 = 5 × 3 + 2. Yani // 3 verir (içinde kaç tam 5 var), % ise 2 verir (kalan). Yazdırma sırası önemli: % önce geliyor, bu yüzden önce 2, sonra 3. \"3 2\" şıkkı tam da bu karışıklığı sınıyor.",
    "Complete the Celsius to Fahrenheit conversion":
        "Celsius'tan Fahrenheit'a çevirmeyi tamamla",
    "Check your candidate against a known pair: 0 °C is 32 °F and 100 °C is 212 °F. Only one option gets both.":
        "Seçtiğini bilinen değerlerle sına: 0 °C 32 °F, 100 °C 212 °F eder. İkisini de yalnızca bir şık tutturur.",
    "Two things differ between the scales and you need both: degrees are a different size (× 9/5) and zero is in a different place (+ 32). celsius * 1.8 fixes only the size and always lands 32 short; celsius + 32 fixes only the offset and is right at 0 °C alone.":
        "İki ölçek iki yerde ayrılır ve ikisi de gerekir: derecelerin boyu farklıdır (× 9/5), sıfırın yeri farklıdır (+ 32). celsius * 1.8 yalnızca boyu düzeltir ve hep 32 eksik kalır. celsius + 32 yalnızca kaymayı düzeltir ve sadece 0 °C'de doğru çıkar.",
    "Floor division with a negative — what prints?":
        "Negatif sayıda tam bölme. Ekrana ne yazılır?",
    "Floor means round down, not drop the decimals. Where does -3.5 go?":
        "Buradaki kural ondalığı atmak değil, aşağı yuvarlamak. -3,5 nereye iner?",
    "// floors towards minus infinity, so -3.5 lands on -4, and Python keeps the remainder the same sign as the divisor, giving 1. C and Java truncate towards zero and print -3 -1 instead — same expression, different answer per language.":
        "// hep aşağı, eksi sonsuza doğru yuvarlar; -3,5 bu yüzden -4 olur. Python'da kalan, bölenle aynı işareti taşır ve 1 çıkar. C ve Java sıfıra doğru keser, -3 ve -1 verir. Aynı işlem, dile göre farklı cevap.",
    "One chained comparison, one spelled out. What prints?":
        "Biri zincirleme, biri açık yazılmış karşılaştırma. Ekrana ne yazılır?",
    "Ask whether Python looks at the middle value once or twice.":
        "Python ortadaki değere bir kez mi bakar, iki kez mi?",
    "Python chains comparisons: 1 < x < 10 means exactly 1 < x and x < 10, with x evaluated once. Most other languages parse it as (1 < x) < 10, which compares a bool against 10 — the reason the chained form reads as a maths expression only in Python.":
        "Python karşılaştırmaları zincirler: 1 < x < 10 ile 1 < x and x < 10 aynı anlama gelir, yalnızca x bir kez hesaplanır. Birçok dil bunu (1 < x) < 10 diye okur ve bir bool'u 10 ile karşılaştırır. Zincirleme yazım Python'da matematikteki gibi çalışır.",
    "All three give the same string. Which one says it best?":
        "Üçü de aynı metni veriyor. Hangisi en açık anlatıyor?",
    "Which one can a reader verify without simulating it?":
        "Okuyan kişi hangisini kafasında çalıştırmadan doğrulayabilir?",
    "Only the first states the rule in the words the reader already has in mind. The list version silently depends on the remainder being a valid index, and the third asks the reader to translate \"not 0\" back into \"is even\" — both are correct and both cost a second read.":
        "Kuralı, okuyanın aklındaki sözlerle yalnızca ilki söylüyor. Listeli olan, kalanın geçerli bir sıra olmasına sessizce güveniyor. Üçüncüsü \"0 değilse\" ifadesini \"çift\" diye çevirmeni istiyor. İkisi de doğru ama ikisini de bir kez daha okuman gerekir.",
    "Index a list by the remainder":
        "Kalanı liste sırası yap",
    "Lean on truthiness":
        "Sıfırın False sayılmasına güven",

    // ── Step 5 ──
    "x is 15. Which letter gets printed?":
        "x 15. Ekrana hangi harf yazılır?",
    "Pick the outer branch first, then work out which side of the inner if you land on.":
        "Önce dıştaki dalı seç, sonra içteki if'in hangi tarafına düştüğünü bul.",
    "Two decisions, not one. 15 > 20 is false so the elif takes over, and inside it 15 % 2 is 1, not 0 — so the inner else runs and prints C. \"None\" would need every branch to fail, which cannot happen once a chain ends in else.":
        "Bir değil, iki karar var. 15 > 20 yanlış, sıra elif'e gelir. İçeride 15 % 2 sonucu 0 değil 1'dir; içteki else çalışır ve C yazılır. Hiçbir şey yazılmaması için hiçbir dalın çalışmaması gerekirdi.",
    "An 18-year-old is told they cannot vote. Which line is wrong?":
        "18 yaşındaki birine oy kullanamayacağı söyleniyor. Hangi satır yanlış?",
    "Substitute 18 into the comparison and read it out loud.":
        "Karşılaştırmada age yerine 18 koy ve yüksek sesle oku.",
    "The rule is \"18 and over\", but > 18 excludes exactly the boundary the rule is about. It needs >=. Off-by-one on a boundary is the most common logic bug there is, and it stays invisible until someone tests the boundary value itself.":
        "Kural \"18 ve üstü\" ama > 18, tam da kuralın sözünü ettiği sınırı dışarıda bırakıyor. >= gerekir. Sınırda bir kaymak çok yaygın bir mantık hatasıdır ve biri sınır değerini denemeden fark edilmez.",
    "a is 0 — does this crash, and what prints?":
        "a 0. Bu kod çöker mi, ekrana ne yazılır?",
    "Ask separately: does the right-hand side ever run, and what does `and` actually hand back?":
        "İki şeyi ayrı sor: sağ taraf hiç çalışıyor mu, `and` aslında ne döndürüyor?",
    "Two things save it. `and` stops as soon as it finds a falsy operand, so b/a never runs — no division by zero. And `and` returns the operand itself, not a boolean, so you get 0 rather than False. This is why `x and x.method()` is a safe guard in Python.":
        "Kodu iki şey kurtarıyor. `and`, False sayılan ilk değerde durur; b/a hiç çalışmaz, sıfıra bölme olmaz. Ayrıca `and` True ya da False değil, değerin kendisini döndürür; bu yüzden False değil 0 görürsün. Python'da `x and x.method()` yazımı bu sayede güvenli bir denetimdir.",
    "Which one locks the user out after three wrong passwords?":
        "Üç yanlış şifreden sonra kullanıcıyı hangisi durdurur?",
    "🔐 Three attempts, then stop asking.":
        "🔐 Üç deneme hakkı, sonra sormayı bırak.",
    "For each one, ask what makes the loop stop when the password is always wrong.":
        "Her biri için sor: şifre hep yanlışsa döngüyü ne durdurur?",
    "Only the first one both stops early on success and counts failures, so it ends after three wrong tries. The third looks almost identical but never increments attempts — the condition stays true forever and it asks endlessly. The last has no limit at all, and the `continue` version never stops on the right password — it always asks three times.":
        "Yalnızca ilki hem doğru şifrede erken duruyor hem yanlışları sayıyor. Üçüncüsü neredeyse aynı görünür ama attempts'i hiç artırmaz, sonsuza dek sorar. Sonuncunun sınırı yok. `continue` kullanan ise doğru şifrede bile durmaz, hep üç kez sorar.",
    "while with a counter":
        "Sayaçlı while",
    "for with continue":
        "continue'lu for",
    "while, break on success":
        "Doğruysa break yapan while",
    "loop until correct":
        "Doğru olana kadar dön",
    "Assemble a grade calculator":
        "Not hesaplayıcıyı sırala",
    "The thresholds have to descend. Ask what an 85 would score if the 70 test came before the 80.":
        "Eşikler büyükten küçüğe inmeli. 70 sınaması 80'den önce gelseydi 85 alan hangi notu alırdı?",
    "The order of the elif tests IS the logic: each one only runs when everything above it failed. Put >= 70 before >= 80 and a score of 85 comes out as a C, because the first test it reaches already passes. The spare line uses == 90, which would match only the single value 90.":
        "elif'lerin sırası mantığın ta kendisidir: her biri ancak üsttekiler tutmazsa çalışır. >= 70'i >= 80'in önüne koyarsan 85 alan C alır, çünkü ulaştığı ilk sınama tutar. Fazladan satırdaki == 90 yalnızca tam 90'ı yakalar.",
    "n is 0. What ends up in `label`?":
        "n 0. `label` içinde ne olur?",
    "Rewrite it as a nested if/else on paper, then follow n = 0 down.":
        "Kâğıda iç içe if/else olarak yaz, sonra n = 0'ı izle.",
    "Read it left to right: n > 0 fails, so the else half is evaluated — and that half is itself another conditional expression. n < 0 also fails, leaving \"zero\". There is no special chaining syntax here, just one conditional nested inside another.":
        "Soldan sağa oku: n > 0 tutmaz, else tarafına geçilir. O taraf da başka bir koşullu ifadedir. n < 0 da tutmaz ve geriye \"zero\" kalır. Burada özel bir yazım yok, yalnızca iç içe iki koşullu ifade var.",
    "A score of 95 is graded \"pass\". Which line is at fault?":
        "95 alan \"pass\" notu alıyor. Suç hangi satırda?",
    "Ask which tests a 95 passes, then which of them the interpreter reaches first.":
        "95 hangi sınamalardan geçer? Python bunlardan hangisine önce ulaşır?",
    "A chain stops at the first true test, and 95 satisfies >= 50 on the way in — the excellent branch is unreachable for every score that could qualify for it. Overlapping ranges have to be ordered from the narrowest upward: 90 first, then 50.":
        "Zincir, tutan ilk sınamada durur ve 95 daha girişte >= 50'yi geçer. excellent dalına, onu hak eden hiçbir not ulaşamaz. Çakışan aralıklarda en dar olan önce gelir: önce 90, sonra 50.",
    "`and` on three numbers. What prints?":
        "Üç sayıda `and`. Ekrana ne yazılır?",
    "Ask what and gives back when it stops early — a True/False, or the value that stopped it?":
        "and erken durduğunda ne döndürür: True/False mu, yoksa onu durduran değeri mi?",
    "and returns an operand, not a boolean: it hands back the first falsy value it meets, or the last value if none are falsy. So 5 passes, 0 stops it, and the 9 is never even evaluated. This is what makes name or \"anonymous\" work as a default.":
        "and, True ya da False değil, değerlerden birini döndürür: False sayılan ilk değeri, yoksa sonuncuyu. 5 geçer, 0 durdurur, 9'a hiç bakılmaz. or da benzer çalışır; name or \"anonymous\" bu sayede varsayılan değer verir.",
    "Two conditional expressions in a row. What prints?":
        "Art arda iki koşullu ifade. Ekrana ne yazılır?",
    "Read it as a sentence: if … else (if … else …). Which branch does 5 land in?":
        "Cümle gibi oku: … ise, değilse (… ise, değilse …). 5 hangi dala düşer?",
    "The else branch holds a second conditional expression, so it reads as if/elif/else: n is not negative, not zero, so \"pos\". Nesting a third one would still work and would still be the point at which a plain if chain becomes the readable choice.":
        "else tarafında ikinci bir koşullu ifade var, yani if/elif/else gibi okunur: n negatif değil, sıfır değil, o hâlde \"pos\". Üçüncüsünü eklemek de çalışırdı ama o noktada düz if zinciri daha okunur olur.",
    "The if body looks fine. What is Python complaining about?":
        "if'in içi düzgün görünüyor. Python neden şikâyet ediyor?",
    "What causes this?":
        "Buna ne sebep olur?",
    "The message says \"unindent\". Ask what Python compares the else column against.":
        "Mesaj \"unindent\" diyor. Python else'in hizasını neyle karşılaştırıyor?",
    "Python matches else to an if by column, and this else is indented to a level that no open block starts at — typically the result of mixing tabs with spaces, which looks identical on screen. The caret marks the column, not a character that is wrong.":
        "Python else'i if ile hizasına bakarak eşleştirir. Bu else, açık hiçbir bloğun başlamadığı bir hizada duruyor. Çoğunlukla sekme ile boşluğun karışmasından olur ve ekranda fark edilmez. ^ işareti yanlış bir karakteri değil, hizayı gösterir.",
    "The else sits at a level no enclosing block uses":
        "else, hiçbir dış bloğun kullanmadığı bir hizada",
    "The else is missing its colon":
        "else'in iki noktası eksik",
    "There is no matching if":
        "Eşleşen bir if yok",
    "The if body is empty":
        "if'in içi boş",
}
