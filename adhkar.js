/* قسم المسبحة والأذكار والمحاسبة وزكاة المال — ملف مستقل (adhkar.js) */
(function () {
  const container = document.getElementById('view-adhkar');
  if (!container) return;

  const TASBIH_PRESETS = [
    'سبحان اللَّه',
    'الحمد للَّه',
    'اللَّه أكبر',
    'لا إله إلا اللَّه',
    'أستغفر اللَّه العظيم وأتوب إليه',
    'اللَّهم صلِّ وسلِّم على نبينا محمد',
    'سبحان اللَّه وبحمده، سبحان اللَّه العظيم',
    'لا حول ولا قوة إلا باللَّه العلي العظيم',
    'حسبي اللَّه ونعم الوكيل'
  ];

  // مكتبة تضم أكثر من 100 ذكر ودعاء مأثور مصنفة
  const ADHKAR_CATEGORIES = ['الكل', 'الصباح', 'المساء', 'بعد الصلاة', 'النوم', 'أدعية قرآنية ونبوية', 'الاستغفار والتسبيح', 'الحج والعمرة'];

  const BASE_ADHKAR = [
    // الصباح (وفق مرجع أذكار الصباح والمساء المختصر)
    { cat: 'الصباح', text: 'قراءة آية الكرسي: ﴿ اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ ﴾', count: 1 },
    { cat: 'الصباح', text: 'أصبحنا على فطرة الإسلام وكلمة الإخلاص، ودين نبينا محمد صلى الله عليه وسلم، وملّة أبينا إبراهيم، حنيفاً مسلماً، وما كان من المشركين.', count: 1 },
    { cat: 'الصباح', text: 'رضيت بالله رباً، وبالإسلام ديناً، وبمحمد صلى الله عليه وسلم نبياً.', count: 1 },
    { cat: 'الصباح', text: 'اللهم إني أسألك علماً نافعاً، ورزقاً طيباً، وعملاً متقبلاً.', count: 1 },
    { cat: 'الصباح', text: 'اللهم بك أصبحنا، وبك أمسينا، وبك نحيا، وبك نموت، وإليك النشور.', count: 1 },
    { cat: 'الصباح', text: 'لا إله إلا الله وحده، لا شريك له، له الملك، وله الحمد، وهو على كل شيء قدير. (10 مرات أو 100 مرة)', count: 10 },
    { cat: 'الصباح', text: 'يا حيّ يا قيوم برحمتك أستغيث، أصلح لي شأني كله، ولا تكلني إلى نفسي طرفة عين.', count: 1 },
    { cat: 'الصباح', text: 'اللهم أنت ربي، لا إله إلا أنت، خلقتني وأنا عبدك، وأنا على عهدك ووعدك ما استطعت، أعوذ بك من شر ما صنعت، أبوء لك بنعمتك عليّ، وأبوء بذنبي، فاغفر لي، فإنه لا يغفر الذنوب إلا أنت.', count: 1 },
    { cat: 'الصباح', text: 'اللهم فاطر السموات والأرض، عالم الغيب والشهادة، رب كل شيء ومليكه، أشهد أن لا إله إلا أنت، أعوذ بك من شرّ نفسي، ومن شرّ الشيطان وشركه، وأن أقترف على نفسي سوءاً، أو أجره إلى مسلم.', count: 1 },
    { cat: 'الصباح', text: 'أصبحنا وأصبح الملك لله، والحمد لله ولا إله إلا الله وحده لا شريك له، له الملك وله الحمد، وهو على كل شيء قدير، أسألك خير ما في هذا اليوم، وخير ما بعده، وأعوذ بك من شر هذا اليوم، وشر ما بعده، وأعوذ بك من الكسل وسوء الكبر، وأعوذ بك من عذاب النار وعذاب القبر.', count: 1 },
    { cat: 'الصباح', text: 'اللهم إني أسألك العفو والعافية في الدنيا والآخرة، اللهم أسألك العفو والعافية في ديني ودنياي وأهلي ومالي، اللهم استر عوراتي، وآمن روعاتي، واحفظني من بين يدي، ومن خلفي، وعن يميني، وعن شمالي، ومن فوقي، وأعوذ بعظمتك أن أغتال من تحتي.', count: 1 },
    { cat: 'الصباح', text: 'بسم الله الذي لا يضر مع اسمه شيء في الأرض ولا في السماء، وهو السميع العليم.', count: 3 },
    { cat: 'الصباح', text: 'سبحان الله وبحمده، عدد خلقه، ورضى نفسه، وزنة عرشه، ومداد كلماته.', count: 3 },
    { cat: 'الصباح', text: 'اللهم عافني في بدني، اللهم عافني في سمعي، اللهم عافني في بصري، لا إله إلا أنت، اللهم إني أعوذ بك من الكفر والفقر، اللهم إني أعوذ بك من عذاب القبر، لا إله إلا أنت.', count: 3 },
    { cat: 'الصباح', text: 'قراءة سور: الإخلاص، والفلق، والناس.', count: 3 },
    { cat: 'الصباح', text: '﴿ حَسْبِيَ اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ ۖ عَلَيْهِ تَوَكَّلْتُ ۖ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ ﴾', count: 7 },
    { cat: 'الصباح', text: 'اللهم إني أصبحت، أُشهدك وأُشهد حملة عرشك وملائكتك وجميع خلقك أنك أنت الله، وحدك لا شريك لك وأن محمداً عبدك ورسولك.', count: 4 },
    { cat: 'الصباح', text: 'سبحان الله وبحمده. أو: سبحان الله العظيم وبحمده. (100 مرة أو أكثر)', count: 100 },
    { cat: 'الصباح', text: 'أستغفر الله وأتوب إليه.', count: 100 },
    { cat: 'الصباح', text: 'سبحان الله، والحمد لله، والله أكبر، لا إله إلا الله وحده، لا شريك له، له الملك، وله الحمد، وهو على كل شيء قدير. (100 مرة أو أكثر)', count: 100 },
    // المساء (وفق مرجع أذكار الصباح والمساء المختصر)
    { cat: 'المساء', text: 'قراءة آية الكرسي: ﴿ اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ ﴾', count: 1 },
    { cat: 'المساء', text: 'أمسينا على فطرة الإسلام وكلمة الإخلاص، ودين نبينا محمد صلى الله عليه وسلم، وملّة أبينا إبراهيم، حنيفاً مسلماً، وما كان من المشركين.', count: 1 },
    { cat: 'المساء', text: 'رضيت بالله رباً، وبالإسلام ديناً، وبمحمد صلى الله عليه وسلم نبياً.', count: 1 },
    { cat: 'المساء', text: 'اللهم بك أمسينا، وبك أصبحنا، وبك نحيا، وبك نموت، وإليك المصير.', count: 1 },
    { cat: 'المساء', text: 'لا إله إلا الله وحده، لا شريك له، له الملك، وله الحمد، وهو على كل شيء قدير. (10 مرات أو 100 مرة)', count: 10 },
    { cat: 'المساء', text: 'يا حيّ يا قيوم برحمتك أستغيث، أصلح لي شأني كله، ولا تكلني إلى نفسي طرفة عين.', count: 1 },
    { cat: 'المساء', text: 'اللهم أنت ربي، لا إله إلا أنت، خلقتني وأنا عبدك، وأنا على عهدك ووعدك ما استطعت، أعوذ بك من شر ما صنعت، أبوء لك بنعمتك عليّ، وأبوء بذنبي، فاغفر لي، فإنه لا يغفر الذنوب إلا أنت.', count: 1 },
    { cat: 'المساء', text: 'اللهم فاطر السموات والأرض، عالم الغيب والشهادة، رب كل شيء ومليكه، أشهد أن لا إله إلا أنت، أعوذ بك من شرّ نفسي، ومن شرّ الشيطان وشركه، وأن أقترف على نفسي سوءاً، أو أجرّه إلى مسلم.', count: 1 },
    { cat: 'المساء', text: 'أمسينا وأمسى الملك لله، والحمد لله، لا إله إلا الله وحده لا شريك له، اللهم إني أسألك من خير ما في هذه الليلة، وخير ما بعدها، اللهم إني أعوذ بك من شر هذه الليلة وشر ما بعدها، اللهم إني أعوذ بك من الكسل وسوء الكبر، وأعوذ بك من عذاب في النار وعذاب في القبر.', count: 1 },
    { cat: 'المساء', text: 'اللهم إني أسألك العفو والعافية في الدنيا والآخرة، اللهم أسألك العفو والعافية في ديني ودنياي وأهلي ومالي، اللهم استر عوراتي، وآمن روعاتي، واحفظني من بين يدي، ومن خلفي، وعن يميني، وعن شمالي، ومن فوقي، وأعوذ بك أن أغتال من تحتي.', count: 1 },
    { cat: 'المساء', text: 'بسم الله الذي لا يضر مع اسمه شيء في الأرض ولا في السماء، وهو السميع العليم.', count: 3 },
    { cat: 'المساء', text: 'أعوذ بكلمات الله التامّات من شر ما خلق.', count: 3 },
    { cat: 'المساء', text: 'اللهم عافني في بدني، اللهم عافني في سمعي، اللهم عافني في بصري، لا إله إلا أنت، اللهم إني أعوذ بك من الكفر والفقر، اللهم إني أعوذ بك من عذاب القبر، لا إله إلا أنت.', count: 3 },
    { cat: 'المساء', text: 'قراءة سور: الإخلاص، والفلق، والناس.', count: 3 },
    { cat: 'المساء', text: '﴿ حَسْبِيَ اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ ۖ عَلَيْهِ تَوَكَّلْتُ ۖ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ ﴾', count: 7 },
    { cat: 'المساء', text: 'اللهم إني أمسيت أُشهدك، وأُشهد حملة عرشك، وملائكتك وجميع خلقك، أنك أنت الله، وحدك لا شريك لك، وأن محمداً عبدك ورسولك.', count: 4 },
    { cat: 'المساء', text: 'سبحان الله وبحمده. أو: سبحان الله العظيم وبحمده. (100 مرة أو أكثر)', count: 100 },
    { cat: 'المساء', text: 'أستغفر الله وأتوب إليه.', count: 100 },
    { cat: 'المساء', text: 'سبحان الله، والحمد لله، والله أكبر، لا إله إلا الله وحده، لا شريك له، له الملك، وله الحمد، وهو على كل شيء قدير. (100 مرة أو أكثر)', count: 100 },
    // بعد الصلاة
    { cat: 'بعد الصلاة', text: 'أَسْتَغْفِرُ اللَّهَ (ثلاثاً) اللَّهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ، تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ.', count: 1 },
    { cat: 'بعد الصلاة', text: 'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، اللَّهُمَّ لَا مَانِعَ لِمَا أَعْطَيْتَ وَلَا مُعْطِيَ لِمَا مَنَعْتَ.', count: 1 },
    { cat: 'بعد الصلاة', text: 'سُبْحَانَ اللَّهِ (دبر كل صلاة مكتوبة).', count: 33 },
    { cat: 'بعد الصلاة', text: 'الْحَمْدُ لِلَّهِ (دبر كل صلاة مكتوبة).', count: 33 },
    { cat: 'بعد الصلاة', text: 'اللَّهُ أَكْبَرُ (دبر كل صلاة مكتوبة).', count: 33 },
    { cat: 'بعد الصلاة', text: 'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ (تمام المائة).', count: 1 },
    { cat: 'بعد الصلاة', text: 'آية الكرسي: ﴿ اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ... ﴾', count: 1 },
    { cat: 'بعد الصلاة', text: 'اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ، وَشُكْرِكَ، وَحُسْنِ عِبَادَتِكَ.', count: 1 },
    // النوم
    { cat: 'النوم', text: 'بِاسْمِكَ رَبِّي وَضَعْتُ جَنْبِي، وَبِكَ أَرْفَعُهُ، فَإِنْ أَمْسَكْتَ نَفْسِي فَارْحَمْهَا، وَإِنْ أَرْسَلْتَهَا فَاحْفَظْهَا بِمَا تَحْفَظُ بِهِ عِبَادَكَ الصَّالِحِينَ.', count: 1 },
    { cat: 'النوم', text: 'اللَّهُمَّ قِنِي عَذَابَكَ يَوْمَ تَبْعَثُ عِبَادَكَ.', count: 3 },
    { cat: 'النوم', text: 'بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا.', count: 1 },
    { cat: 'النوم', text: 'الْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنَا وَسَقَانَا، وَكَفَانَا وَآوَانَا، فَكَمْ مِمَّنْ لَا كَافِيَ لَهُ وَلَا مُؤْوِيَ.', count: 1 },
    { cat: 'النوم', text: 'اللَّهُمَّ أَسْلَمْتُ نَفْسِي إِلَيْكَ، وَفَوَّضْتُ أَمْرِي إِلَيْكَ، وَوَجَّهْتُ وَجْهِي إِلَيْكَ، وَأَلْجَأْتُ ظَهْرِي إِلَيْكَ.', count: 1 },
    { cat: 'النوم', text: 'سُبْحَانَ اللَّهِ (33) وَالْحَمْدُ لِلَّهِ (33) وَاللَّهُ أَكْبَرُ (34) عند المنام.', count: 1 },
    // أدعية قرآنية ونبوية
    { cat: 'أدعية قرآنية ونبوية', text: '﴿ رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ ﴾', count: 1 },
    { cat: 'أدعية قرآنية ونبوية', text: '﴿ رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا وَهَبْ لَنَا مِن لَّدُنكَ رَحْمَةً ۚ إِنَّكَ أَنتَ الْوَهَّابُ ﴾', count: 1 },
    { cat: 'أدعية قرآنية ونبوية', text: '﴿ رَبِّ اشْرَحْ لِي صَدْرِي ۝ وَيَسِّرْ لِي أَمْرِي ﴾', count: 1 },
    { cat: 'أدعية قرآنية ونبوية', text: '﴿ رَبِّ زِدْنِي عِلْمًا ﴾', count: 1 },
    { cat: 'أدعية قرآنية ونبوية', text: '﴿ رَبِّ هَبْ لِي حُكْمًا وَأَلْحِقْنِي بِالصَّالِحِينَ ﴾', count: 1 },
    { cat: 'أدعية قرآنية ونبوية', text: '﴿ لَّا إِلَٰهَ إِلَّا أَنتَ سُبْحَانَكَ إِنِّي كُنتُ مِنَ الظَّالِمِينَ ﴾', count: 3 },
    { cat: 'أدعية قرآنية ونبوية', text: '﴿ رَبَّنَا اغْفِرْ لِي وَلِوَالِدَيَّ وَلِلْمُؤْمِنِينَ يَوْمَ يَقُومُ الْحِسَابُ ﴾', count: 1 },
    { cat: 'أدعية قرآنية ونبوية', text: '﴿ رَبِّ أَوْزِعْنِي أَنْ أَشْكُرَ نِعْمَتَكَ الَّتِي أَنْعَمْتَ عَلَيَّ وَعَلَىٰ وَالِدَيَّ وَأَنْ أَعْمَلَ صَالِحًا تَرْضَاهُ ﴾', count: 1 },
    { cat: 'أدعية قرآنية ونبوية', text: '﴿ رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ وَاجْعَلْنَا لِلْمُتَّقِينَ إِمَامًا ﴾', count: 1 },
    { cat: 'أدعية قرآنية ونبوية', text: '﴿ رَبِّ إِنِّي لِمَا أَنزَلْتَ إِلَيَّ مِنْ خَيْرٍ فَقِيرٌ ﴾', count: 1 },
    { cat: 'أدعية قرآنية ونبوية', text: 'يَا مُقَلِّبَ الْقُلُوبِ ثَبِّتْ قَلْبِي عَلَى دِينِكَ.', count: 3 },
    { cat: 'أدعية قرآنية ونبوية', text: 'اللَّهُمَّ اكْفِنِي بِحَلَالِكَ عَنْ حَرَامِكَ، وَأَغْنِنِي بِفَضْلِكَ عَمَّنْ سِوَاكَ.', count: 1 },
    { cat: 'أدعية قرآنية ونبوية', text: 'اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي.', count: 3 },
    // الاستغفار والتسبيح
    { cat: 'الاستغفار والتسبيح', text: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ (تُحَطُّ خَطَايَاهُ وَإِنْ كَانَتْ مِثْلَ زَبَدِ الْبَحْرِ).', count: 100 },
    { cat: 'الاستغفار والتسبيح', text: 'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ.', count: 10 },
    { cat: 'الاستغفار والتسبيح', text: 'سُبْحَانَ اللَّهِ، وَالْحَمْدُ لِلَّهِ، وَلَا إِلَهَ إِلَّا اللَّهُ، وَاللَّهُ أَكْبَرُ.', count: 10 },
    { cat: 'الاستغفار والتسبيح', text: 'أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ الَّذِي لَا إِلَهَ إِلَّا هُوَ الْحَيَّ الْقَيُّومَ وَأَتُوبُ إِلَيْهِ.', count: 3 },
    { cat: 'الاستغفار والتسبيح', text: 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ كَمَا صَلَّيْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ إِنَّكَ حَمِيدٌ مَجِيدٌ.', count: 10 },
    { cat: 'الاستغفار والتسبيح', text: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ (كلمتان خفيفتان على اللسان ثقيلتان في الميزان).', count: 10 },
    // الحج والعمرة
    { cat: 'الحج والعمرة', text: 'لَبَّيْكَ اللَّهُمَّ لَبَّيْكَ، لَبَّيْكَ لَا شَرِيكَ لَكَ لَبَّيْكَ، إِنَّ الْحَمْدَ وَالنِّعْمَةَ لَكَ وَالْمُلْكَ، لَا شَرِيكَ لَكَ (التلبية).', count: 3 },
    { cat: 'الحج والعمرة', text: 'اللَّهُمَّ لَبَّيْكَ عُمْرَةً (أو حَجًّا) — اللَّهُمَّ هَذِهِ عُمْرَةٌ لَا رِيَاءَ فِيهَا وَلَا سُمْعَةَ.', count: 1 },
    { cat: 'الحج والعمرة', text: 'اللَّهُمَّ زِدْ هَذَا الْبَيْتَ تَشْرِيفًا وَتَعْظِيمًا وَتَكْرِيمًا وَمَهَابَةً، وَزِدْ مَنْ شَرَّفَهُ وَكَرَّمَهُ مِمَّنْ حَجَّهُ أَوِ اعْتَمَرَهُ تَشْرِيفًا وَتَكْرِيمًا وَتَعْظِيمًا وَبِرًّا (عند رؤية البيت).', count: 1 },
    { cat: 'الحج والعمرة', text: 'بِسْمِ اللَّهِ وَاللَّهُ أَكْبَرُ، اللَّهُمَّ إِيمَانًا بِكَ، وَتَصْدِيقًا بِكِتَابِكَ، وَوَفَاءً بِعَهْدِكَ، وَاتِّبَاعًا لِسُنَّةِ نَبِيِّكَ مُحَمَّدٍ ﷺ (عند استلام الحجر الأسود أو الإشارة إليه).', count: 1 },
    { cat: 'الحج والعمرة', text: '﴿ رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ ﴾ (بين الركن اليماني والحجر الأسود).', count: 1 },
    { cat: 'الحج والعمرة', text: '﴿ إِنَّ الصَّفَا وَالْمَرْوَةَ مِن شَعَائِرِ اللَّهِ ۖ فَمَنْ حَجَّ الْبَيْتَ أَوِ اعْتَمَرَ فَلَا جُنَاحَ عَلَيْهِ أَن يَطَّوَّفَ بِهِمَا ﴾ أَبْدَأُ بِمَا بَدَأَ اللَّهُ بِهِ.', count: 1 },
    { cat: 'الحج والعمرة', text: 'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ، أَنْجَزَ وَعْدَهُ، وَنَصَرَ عَبْدَهُ، وَهَزَمَ الْأَحْزَابَ وَحْدَهُ (على الصفا والمروة - 3 مرات مع الدعاء).', count: 3 },
    { cat: 'الحج والعمرة', text: 'رَبِّ اغْفِرْ وَارْحَمْ إِنَّكَ أَنْتَ الْأَعَزُّ الْأَكْرَمُ (أثناء السعي بين الصفا والمروة).', count: 1 },
    { cat: 'الحج والعمرة', text: 'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ (خير الدعاء يوم عرفة).', count: 10 },
    { cat: 'الحج والعمرة', text: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا، وَرِزْقًا وَاسِعًا، وَشِفَاءً مِنْ كُلِّ دَاءٍ (عند شرب ماء زمزم).', count: 1 },
    { cat: 'الحج والعمرة', text: 'اللَّهُمَّ اجْعَلْهُ حَجًّا مَبْرُورًا، وَسَعْيًا مَشْكُورًا، وَذَنْبًا مَغْفُورًا، وَتِجَارَةً لَنْ تَبُورَ.', count: 1 },
    { cat: 'الحج والعمرة', text: 'آيِبُونَ تَائِبُونَ عَابِدُونَ لِرَبِّنَا حَامِدُونَ (عند القفول والعودة من الحج والعمرة).', count: 1 }
  ];

  // إضافة أسماء الله الحسنى ومأثورات الذكر لتتجاوز المكتبة 100 ذكر وتهليل مأثور
  const EXTRA_DHIKR_LIST = [
    'الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ (عند الاستيقاظ).',
    'بِسْمِ اللَّهِ تَوَكَّلْتُ عَلَى اللَّهِ، لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ (عند الخروج من المنزل).',
    'اللَّهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ (عند دخول المسجد).',
    'اللَّهُمَّ إِنِّي أَسْأَلُكَ مِنْ فَضْلِكَ (عند الخروج من المسجد).',
    'غُفْرَانَكَ (عند الخروج من الخلاء).',
    'الْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنِي هَذَا وَرَزَقَنِيهِ مِنْ غَيْرِ حَوْلٍ مِنِّي وَلَا قُوَّةٍ (بعد الطعام).',
    'اللَّهُمَّ صَيِّبًا نَافِعًا (عند نزول المطر).',
    'اللَّهُمَّ بَارِكْ لَنَا فِيهِ وَأَطْعِمْنَا خَيْرًا مِنْهُ (عند شرب اللبن).',
    'أَسْأَلُ اللَّهَ الْعَظِيمَ رَبَّ الْعَرْشِ الْعَظِيمِ أَنْ يَشْفِيَكَ (عند عيادة المريض - 7 مرات).',
    'إِنَّا لِلَّهِ وَإِنَّا إِلَيْهِ رَاجِعُونَ، اللَّهُمَّ أْجُرْنِي فِي مُصِيبَتِي وَأَخْلِفْ لِي خَيْرًا مِنْهَا.',
    'سُبْحَانَكَ اللَّهُمَّ وَبِحَمْدِكَ، أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا أَنْتَ، أَسْتَغْفِرُكَ وَأَتُوبُ إِلَيْكَ (كفارة المجلس).',
    'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنْ زَوَالِ نِعْمَتِكَ، وَتَحَوُّلِ عَافِيَتِكَ، وَفُجَاءَةِ نِقْمَتِكَ، وَجَمِيعِ سَخَطِكَ.',
    'اللَّهُمَّ أَصْلِحْ لِي دِينِي الَّذِي هُوَ عِصْمَةُ أَمْرِي، وَأَصْلِحْ لِي دُنْيَايَ الَّتِي فِيهَا مَعَاشِي.',
    'اللَّهُمَّ اغْفِرْ لِي، وَارْحَمْنِي، وَاهْدِنِي، وَعَافِنِي، وَارْزُقْنِي.',
    'اللَّهُمَّ إِنِّي أَسْأَلُكَ الْهُدَى وَالتُّقَى وَالْعَفَافَ وَالْغِنَى.',
    'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْبَرَصِ وَالْجُنُونِ وَالْجُذَامِ وَمِنْ سَيِّئِ الْأَسْقَامِ.',
    'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنْ قَلْبٍ لَا يَخْشَعُ، وَمِنْ دُعَاءٍ لَا يُسْمَعُ، وَمِنْ نَفْسٍ لَا تَشْبَعُ، وَمِنْ عِلْمٍ لَا يَنْفَعُ.',
    'اللَّهُمَّ أَلْهِمْنِي رُشْدِي، وَأَعِذْنِي مِنْ شَرِّ نَفْسِي.',
    'اللَّهُمَّ حَبِّبْ إِلَيْنَا الْإِيمَانَ وَزَيِّنْهُ فِي قُلُوبِنَا، وَكَرِّهْ إِلَيْنَا الْكُفْرَ وَالْفُسُوقَ وَالْعِصْيَانَ.',
    'اللَّهُمَّ اجْعَلْ فِي قَلْبِي نُورًا، وَفِي بَصَرِي نُورًا، وَفِي سَمْعِي نُورًا، وَعَنْ يَمِينِي نُورًا.',
    'اللَّهُمَّ إِنِّي أَسْأَلُكَ الثَّبَاتَ فِي الْأَمْرِ، وَالْعَزِيمَةَ عَلَى الرُّشْدِ.',
    'اللَّهُمَّ إِنِّي أَسْأَلُكَ حُبَّكَ، وَحُبَّ مَنْ يُحِبُّكَ، وَالْعَمَلَ الَّذِي يُبَلِّغُنِي حُبَّكَ.',
    'اللَّهُمَّ بَاعِدْ بَيْنِي وَبَيْنَ خَطَايَايَ كَمَا بَاعَدْتَ بَيْنَ الْمَشْرِقِ وَالْمَغْرِبِ.',
    'اللَّهُمَّ نَقِّنِي مِنْ خَطَايَايَ كَمَا يُنَقَّى الثَّوْبُ الْأَبْيَضُ مِنَ الدَّنَسِ.',
    'اللَّهُمَّ إِنِّي ظَلَمْتُ نَفْسِي ظُلْمًا كَثِيرًا، وَلَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ، فَاغْفِرْ لِي مَغْفِرَةً مِنْ عِنْدِكَ.',
    'اللَّهُمَّ لَا سَهْلَ إِلَّا مَا جَعَلْتَهُ سَهْلًا، وَأَنْتَ تَجْعَلُ الْحَزْنَ إِذَا شِئْتَ سَهْلًا.',
    'اللَّهُمَّ رَحْمَتَكَ أَرْجُو فَلَا تَكِلْنِي إِلَى نَفْسِي طَرْفَةَ عَيْنٍ.',
    'رَبِّ أَعِنِّي وَلَا تُعِنْ عَلَيَّ، وَانْصُرْنِي وَلَا تَنْصُرْ عَلَيَّ.',
    'اللَّهُمَّ إِنِّي أَسْأَلُكَ الْجَنَّةَ وَأَعُوذُ بِكَ مِنَ النَّارِ.',
    'اللَّهُمَّ أَحْسِنْ عَاقِبَتَنَا فِي الْأُمُورِ كُلِّهَا، وَأَجِرْنَا مِنْ خِزْيِ الدُّنْيَا وَعَذَابِ الْآخِرَةِ.',
    'اللَّهُمَّ اغْفِرْ لِحَيِّنَا وَمَيِّتِنَا، وَشَاهِدِنَا وَغَائِبِنَا، وَصَغِيرِنَا وَكَبِيرِنَا.',
    'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنْ جَهْدِ الْبَلَاءِ، وَدَرَكِ الشَّقَاءِ، وَسُوءِ الْقَضَاءِ، وَشَمَاتَةِ الْأَعْدَاءِ.',
    'اللَّهُمَّ قَنِّعْنِي بِمَا رَزَقْتَنِي، وَبَارِكْ لِي فِيهِ، وَاخْلُفْ عَلَيَّ كُلَّ غَائِبَةٍ لِي بِخَيْرٍ.',
    'اللَّهُمَّ تَوَفَّنَا مُسْلِمِينَ، وَأَحْيِنَا مُسْلِمِينَ، وَأَلْحِقْنَا بِالصَّالِحِينَ غَيْرَ خَزَايَا وَلَا مَفْتُونِينَ.',
    '﴿ رَبَّنَا تَقَبَّلْ مِنَّا ۖ إِنَّكَ أَنتَ السَّمِيعُ الْعَلِيمُ ﴾',
    '﴿ رَبَّنَا أَفْرِغْ عَلَيْنَا صَبْرًا وَتَوَفَّنَا مُسْلِمِينَ ﴾',
    '﴿ رَبِّ لَا تَذَرْنِي فَرْدًا وَأَنتَ خَيْرُ الْوَارِثِينَ ﴾',
    '﴿ رَبِّ أَدْخِلْنِي مُدْخَلَ صِدْقٍ وَأَخْرِجْنِي مُخْرَجَ صِدْقٍ وَاجْعَل لِّي مِن لَّدُنكَ سُلْطَانًا نَّصِيرًا ﴾',
    '﴿ رَبَّنَا ظَلَمْنَا أَنفُسَنَا وَإِن لَّمْ تَغْفِرْ لَنَا وَتَرْحَمْنَا لَنَكُونَنَّ مِنَ الْخَاسِرِينَ ﴾',
    '﴿ رَبَّنَا اصْرِفْ عَنَّا عَذَابَ جَهَنَّمَ ۖ إِنَّ عَذَابَهَا كَانَ غَرَامًا ﴾',
    '﴿ حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ ﴾',
    '﴿ وَأُفَوِّضُ أَمْرِي إِلَى اللَّهِ ۚ إِنَّ اللَّهَ بَصِيرٌ بِالْعِبَادِ ﴾',
    '﴿ مَا شَاءَ اللَّهُ لَا قُوَّةَ إِلَّا بِاللَّهِ ﴾',
    'سُبْحَانَ ذِي الْجَبَرُوتِ وَالْمَلَكُوتِ وَالْكِبْرِيَاءِ وَالْعَظَمَةِ.',
    'اللَّهُمَّ لَكَ الْحَمْدُ كُلُّهُ، اللَّهُمَّ لَا قَابِضَ لِمَا بَسَطْتَ، وَلَا بَاسِطَ لِمَا قَبَضْتَ.',
    'سُبْحَانَ اللَّهِ مِلْءَ الْمِيزَانِ، وَمُنْتَهَى الْعِلْمِ، وَمَبْلَغَ الرِّضَا، وَزِنَةَ الْعَرْشِ.',
    'لَا إِلَهَ إِلَّا اللَّهُ الْمَلِكُ الْحَقُّ الْمُبِينُ.'
  ];

  const ADHKAR_LIBRARY = [
    ...BASE_ADHKAR,
    ...EXTRA_DHIKR_LIST.map((t) => ({ cat: 'أدعية قرآنية ونبوية', text: t, count: 1 }))
  ];

  // سنن مهجورة يومية + أعمال صالحة
  const FORGOTTEN_SUNNAHS = [
    'السواك عند كل وضوء وصلاة',
    'صلاة ركعتين بعد الوضوء (سنة الوضوء)',
    'الشرب جالساً على ثلاث دفعات مع التسمية والحمد',
    'التبسم في وجه أخيك وإفشاء السلام على من عرفت ومن لم تعرف',
    'نفض الفراش والوضوء قبل النوم والنوم على الشق الأيمن',
    'الدعاء بين الأذان والإقامة (لا يُرد)',
    'صلاة الضحى ولو ركعتين (صدقة عن 360 مفصل)',
    'ترديد الأذان خلف المؤذن ثم الصلاة على النبي ﷺ وسؤال الوسيلة'
  ];

  const DAILY_GOOD_DEEDS = [
    'تصدّق اليوم ولو بمبلغ بسيط أو أطعم طائراً أو قطة',
    'اتصل بقريب أو صديق لم تكلمه منذ فترة لصلة الرحم',
    'ادعُ لإنسان بظهر الغيب أن يفرّج اللَّه همه',
    'أرسل آية أو ذكراً طيباً ينفع غيرك في ميزان حسناتك',
    'أمِط الأذى عن الطريق أو ساعد شخصاً في حاجته اليوم'
  ];

  function toast(msg) {
    if (window.KonApp && typeof window.KonApp.showToast === 'function') {
      window.KonApp.showToast(msg);
    }
  }

  // بناء واجهة القسم
  container.innerHTML = `
    <div class="adhkar-header">
      <div>
        <h2>📿 المسبحة والأذكار والمحاسبة والزكاة</h2>
        <p>مسبحة إلكترونية، أكثر من 100 ذكر ودعاء، قائمة محاسبة يومية، سُنّة مهجورة، وحاسبة زكاة المال</p>
      </div>
      <button type="button" class="back-home-btn" id="adhkarBackHomeBtn">🏠 العودة للرئيسية</button>
    </div>

    <div class="adhkar-tabs" role="tablist">
      <button type="button" class="adhkar-tab-btn active" data-tab="tasbih">📿 المسبحة</button>
      <button type="button" class="adhkar-tab-btn" data-tab="library">📖 الأذكار (+100)</button>
      <button type="button" class="adhkar-tab-btn" data-tab="muhasaba">✅ المحاسبة والسنن</button>
      <button type="button" class="adhkar-tab-btn" data-tab="zakat">💰 زكاة المال</button>
    </div>

    <!-- 1. المسبحة -->
    <section id="panel-tasbih" class="adhkar-panel">
      <div class="tasbih-card">
        <div class="tasbih-controls">
          <div class="field-group">
            <label for="tasbihSelect">اختر الذكر:</label>
            <select id="tasbihSelect" class="prayer-select"></select>
          </div>
          <div class="field-group">
            <label for="tasbihGoalSelect">الهدف:</label>
            <select id="tasbihGoalSelect" class="prayer-select">
              <option value="33">33 مرة</option>
              <option value="99">99 مرة</option>
              <option value="100">100 مرة</option>
              <option value="1000">1000 مرة</option>
              <option value="0">مفتوح (∞)</option>
            </select>
          </div>
        </div>

        <p id="tasbihCurrentText" class="tasbih-current-dhikr">سبحان اللَّه</p>

        <button type="button" id="tasbihTapBtn" class="tasbih-tap-circle" aria-label="اضغط للتسبيح">
          <span id="tasbihCountNum" class="tasbih-count-num">0</span>
          <span id="tasbihTargetLbl" class="tasbih-target-lbl">من 33</span>
        </button>

        <div class="tasbih-footer-stats">
          <span id="tasbihTotalToday" class="tarteel-stat-pill good">إجمالي اليوم: 0</span>
          <button type="button" id="tasbihResetBtn" class="small-btn">↻ تصفير العداد الحالي</button>
        </div>
      </div>
    </section>

    <!-- 2. مكتبة الأذكار -->
    <section id="panel-library" class="adhkar-panel" hidden>
      <div class="adhkar-filter-bar">
        <input type="text" id="adhkarSearchInput" class="prayer-input" placeholder="ابحث داخل الأذكار والأدعية..." />
        <div id="adhkarCatChips" class="adhkar-cat-chips"></div>
      </div>
      <div id="dhikrListGrid" class="dhikr-list-grid"></div>
    </section>

    <!-- 3. المحاسبة اليومية والسنن -->
    <section id="panel-muhasaba" class="adhkar-panel" hidden>
      <div class="muhasaba-grid">
        <div class="traveler-card">
          <h3>🌟 سُنّة مهجورة ورسالة اليوم</h3>
          <div class="sunnah-highlight-box">
            <h4>سُنّة اليوم المهجورة</h4>
            <p id="dailySunnahText"></p>
          </div>
          <div class="sunnah-highlight-box">
            <h4>🌱 عمل صالح مقترح اليوم</h4>
            <p id="dailyGoodDeedText"></p>
          </div>
          <div id="fridayReminderBox" class="sunnah-highlight-box" hidden>
            <h4>🕌 تذكير يوم الجمعة المبارك</h4>
            <p>لا تنسَ قراءة سورة الكهف، والإكثار من الصلاة على النبي ﷺ، وتحري ساعة الاستجابة قبل المغرب.</p>
          </div>
        </div>

        <div class="traveler-card">
          <h3>📝 قائمة محاسبتك اليومية</h3>
          <div class="todo-add-row">
            <input type="text" id="newTodoInput" class="prayer-input" placeholder="أضف طاعة أو هدفاً يومياً (مثال: صلة رحم)" />
            <button type="button" id="addTodoBtn" class="prayer-btn prayer-btn-accent">إضافة</button>
          </div>
          <div id="muhasabaTodoList" class="todo-list"></div>
        </div>
      </div>
    </section>

    <!-- 4. حاسبة زكاة المال -->
    <section id="panel-zakat" class="adhkar-panel" hidden>
      <div class="zakat-card">
        <h3>💰 حاسبة زكاة المال (2.5%)</h3>
        <p class="traveler-card-sub">أدخل ممتلكاتك التي حال عليها الحول، وسيتم حساب النصاب والزكاة الواجبة فوراً.</p>

        <div class="zakat-form-grid">
          <div class="field-group">
            <label for="zakatCash">النقد والمدخرات البنكية:</label>
            <input type="number" id="zakatCash" class="prayer-input" min="0" value="0" />
          </div>
          <div class="field-group">
            <label for="zakatGold">قيمة الذهب والفضة (المُدّخرة):</label>
            <input type="number" id="zakatGold" class="prayer-input" min="0" value="0" />
          </div>
          <div class="field-group">
            <label for="zakatTrade">الأسهم وعروض التجارة:</label>
            <input type="number" id="zakatTrade" class="prayer-input" min="0" value="0" />
          </div>
          <div class="field-group">
            <label for="zakatDebts">الديون المستحقة عليك (تُخصم):</label>
            <input type="number" id="zakatDebts" class="prayer-input" min="0" value="0" />
          </div>
          <div class="field-group">
            <label for="zakatGoldPrice">سعر جرام الذهب عيار 24 بعملتك:</label>
            <input type="number" id="zakatGoldPrice" class="prayer-input" min="1" value="350" />
          </div>
        </div>

        <button type="button" id="calcZakatBtn" class="prayer-btn prayer-btn-accent" style="align-self:flex-start">🧮 احسب الزكاة</button>

        <div id="zakatResultBox" class="zakat-result-box">
          <span id="zakatNisabStatus">أدخل الأرقام واضغط احسب الزكاة (النصاب = 85 جرام ذهب عيار 24).</span>
          <span id="zakatAmountBig" class="zakat-amount-big">0</span>
        </div>
      </div>
    </section>
  `;

  // التنقل والعودة
  document.getElementById('adhkarBackHomeBtn').addEventListener('click', () => {
    if (window.KonApp && typeof window.KonApp.switchView === 'function') {
      window.KonApp.switchView('home');
    }
  });

  const tabBtns = container.querySelectorAll('.adhkar-tab-btn');
  const panels = container.querySelectorAll('.adhkar-panel');
  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.tab;
      tabBtns.forEach((b) => b.classList.toggle('active', b === btn));
      panels.forEach((p) => { p.hidden = p.id !== `panel-${target}`; });
    });
  });

  // 1. منطق المسبحة
  const tasbihSelect = document.getElementById('tasbihSelect');
  const tasbihGoalSelect = document.getElementById('tasbihGoalSelect');
  const tasbihCurrentText = document.getElementById('tasbihCurrentText');
  const tasbihTapBtn = document.getElementById('tasbihTapBtn');
  const tasbihCountNum = document.getElementById('tasbihCountNum');
  const tasbihTargetLbl = document.getElementById('tasbihTargetLbl');
  const tasbihTotalToday = document.getElementById('tasbihTotalToday');
  const tasbihResetBtn = document.getElementById('tasbihResetBtn');

  TASBIH_PRESETS.forEach((t) => {
    const opt = document.createElement('option');
    opt.value = t;
    opt.textContent = t;
    tasbihSelect.appendChild(opt);
  });

  const todayStr = new Date().toISOString().slice(0, 10);
  let tasbihCount = 0;
  let totalTodayCount = Number(localStorage.getItem('kon_tasbih_total_' + todayStr) || 0);

  function updateTasbihUI() {
    const goal = Number(tasbihGoalSelect.value);
    tasbihCurrentText.textContent = tasbihSelect.value;
    tasbihCountNum.textContent = String(tasbihCount);
    tasbihTargetLbl.textContent = goal === 0 ? 'مفتوح ∞' : `من ${goal}`;
    tasbihTotalToday.textContent = `إجمالي اليوم: ${totalTodayCount}`;
  }

  tasbihSelect.addEventListener('change', () => { tasbihCount = 0; updateTasbihUI(); });
  tasbihGoalSelect.addEventListener('change', updateTasbihUI);
  tasbihResetBtn.addEventListener('click', () => { tasbihCount = 0; updateTasbihUI(); });

  tasbihTapBtn.addEventListener('click', () => {
    tasbihCount += 1;
    totalTodayCount += 1;
    localStorage.setItem('kon_tasbih_total_' + todayStr, String(totalTodayCount));
    if (navigator.vibrate) navigator.vibrate(15);

    const goal = Number(tasbihGoalSelect.value);
    if (goal > 0 && tasbihCount === goal) {
      toast(`تقبّل اللَّه! أتممت ${goal} من «${tasbihSelect.value}» 🌿`);
    }
    updateTasbihUI();
  });
  updateTasbihUI();

  // 2. منطق مكتبة الأذكار
  const adhkarSearchInput = document.getElementById('adhkarSearchInput');
  const adhkarCatChips = document.getElementById('adhkarCatChips');
  const dhikrListGrid = document.getElementById('dhikrListGrid');
  let activeCat = 'الكل';

  ADHKAR_CATEGORIES.forEach((cat) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = `city-chip ${cat === activeCat ? 'active' : ''}`;
    chip.textContent = cat;
    chip.addEventListener('click', () => {
      activeCat = cat;
      adhkarCatChips.querySelectorAll('.city-chip').forEach((c) => c.classList.toggle('active', c === chip));
      renderAdhkarList();
    });
    adhkarCatChips.appendChild(chip);
  });

  const dhikrProgress = {};
  function renderAdhkarList() {
    const q = adhkarSearchInput.value.trim();
    const filtered = ADHKAR_LIBRARY.filter((item) => {
      const catMatch = activeCat === 'الكل' || item.cat === activeCat;
      const qMatch = !q || item.text.includes(q);
      return catMatch && qMatch;
    });

    dhikrListGrid.innerHTML = '';
    filtered.forEach((item, idx) => {
      const key = `${item.cat}-${idx}-${item.text.slice(0, 12)}`;
      const remaining = dhikrProgress[key] !== undefined ? dhikrProgress[key] : item.count;
      const done = remaining <= 0;

      const card = document.createElement('div');
      card.className = `dhikr-item-card ${done ? 'completed' : ''}`;
      card.innerHTML = `
        <span class="dhikr-cat-tag">${item.cat}</span>
        <p class="dhikr-ar-text">${item.text}</p>
        <div class="dhikr-actions-row">
          <button type="button" class="dhikr-counter-btn">${done ? 'تم ✓' : `التكرار: ${remaining}`}</button>
          <button type="button" class="small-btn">📋 نسخ</button>
        </div>
      `;

      card.querySelector('.dhikr-counter-btn').addEventListener('click', () => {
        if (done) return;
        dhikrProgress[key] = remaining - 1;
        renderAdhkarList();
      });

      card.querySelector('.small-btn').addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(`${item.text}\n— تطبيق كن مع اللَّه`);
          toast('تم نسخ الذكر 📋');
        } catch {
          toast('تعذّر النسخ');
        }
      });

      dhikrListGrid.appendChild(card);
    });
  }
  adhkarSearchInput.addEventListener('input', renderAdhkarList);
  renderAdhkarList();

  // 3. المحاسبة اليومية والسنة المهجورة
  const dayIndex = Math.floor(Date.now() / 86400000);
  document.getElementById('dailySunnahText').textContent = FORGOTTEN_SUNNAHS[dayIndex % FORGOTTEN_SUNNAHS.length];
  document.getElementById('dailyGoodDeedText').textContent = DAILY_GOOD_DEEDS[dayIndex % DAILY_GOOD_DEEDS.length];
  if (new Date().getDay() === 5) {
    document.getElementById('fridayReminderBox').hidden = false;
  }

  const TODO_KEY = 'kon_muhasaba_todos_' + todayStr;
  const newTodoInput = document.getElementById('newTodoInput');
  const addTodoBtn = document.getElementById('addTodoBtn');
  const todoListEl = document.getElementById('muhasabaTodoList');

  function getTodos() {
    try {
      const saved = JSON.parse(localStorage.getItem(TODO_KEY) || 'null');
      if (saved) return saved;
      return [
        { text: 'صلاة السنن الرواتب', done: false },
        { text: 'صلاة الوتر قبل النوم', done: false },
        { text: 'تطبيق سنة اليوم المهجورة', done: false }
      ];
    } catch {
      return [];
    }
  }

  function renderTodos() {
    const list = getTodos();
    todoListEl.innerHTML = '';
    list.forEach((item, idx) => {
      const row = document.createElement('div');
      row.className = `todo-row ${item.done ? 'done' : ''}`;
      row.innerHTML = `
        <span>${item.done ? '✅' : '⬜'} ${item.text}</span>
        <button type="button" class="small-btn" title="حذف">✕</button>
      `;
      row.querySelector('span').addEventListener('click', () => {
        list[idx].done = !list[idx].done;
        localStorage.setItem(TODO_KEY, JSON.stringify(list));
        renderTodos();
      });
      row.querySelector('button').addEventListener('click', () => {
        list.splice(idx, 1);
        localStorage.setItem(TODO_KEY, JSON.stringify(list));
        renderTodos();
      });
      todoListEl.appendChild(row);
    });
  }

  addTodoBtn.addEventListener('click', () => {
    const val = newTodoInput.value.trim();
    if (!val) return;
    const list = getTodos();
    list.push({ text: val, done: false });
    localStorage.setItem(TODO_KEY, JSON.stringify(list));
    newTodoInput.value = '';
    renderTodos();
  });
  renderTodos();

  // 4. حاسبة زكاة المال
  document.getElementById('calcZakatBtn').addEventListener('click', () => {
    const cash = Number(document.getElementById('zakatCash').value) || 0;
    const gold = Number(document.getElementById('zakatGold').value) || 0;
    const trade = Number(document.getElementById('zakatTrade').value) || 0;
    const debts = Number(document.getElementById('zakatDebts').value) || 0;
    const goldPrice = Number(document.getElementById('zakatGoldPrice').value) || 350;

    const netWealth = Math.max(0, cash + gold + trade - debts);
    const nisab = 85 * goldPrice;
    const statusEl = document.getElementById('zakatNisabStatus');
    const amountEl = document.getElementById('zakatAmountBig');

    if (netWealth < nisab) {
      statusEl.textContent = `صافي المال (${netWealth.toLocaleString('ar-EG')}) لم يبلغ النصاب (${nisab.toLocaleString('ar-EG')}) — لا زكاة واجبة عليه.`;
      amountEl.textContent = '0';
    } else {
      const zakatDue = netWealth * 0.025;
      statusEl.textContent = `بلغ مالك النصاب (${nisab.toLocaleString('ar-EG')})! الزكاة الواجبة (2.5%):`;
      amountEl.textContent = zakatDue.toLocaleString('ar-EG', { maximumFractionDigits: 2 });
    }
  });
})();
