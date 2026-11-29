// =========================================================================
// ON WAY – Coffee & More (Assiut) | Owner Configuration File
// ملف الإعدادات الخاص بالمالك فقط - عدّل القيم هنا عند الحاجة
// =========================================================================
window.ONWAY_CONFIG = {
  // كلمة مرور لوحة المدير مشفرة بـ SHA-256 (الكلمة الافتراضية: ONWAY1945)
  // لتغييرها: افتح لوحة المدير -> الإعدادات والحماية -> تغيير كلمة المرور وانسخ الكود الجديد هنا
  managerPasswordHash: "2bf84f6e22f96eb8aeac29c130f19e251c2f1e7b2579f2c021b31040418ecb0f",

  // رابط قاعدة بيانات Firebase Realtime Database للمزامنة اللحظية بين كل الموبايلات (اختياري ومجاني 100%)
  // مثال: "https://onway-cafe-assiut-default-rtdb.firebaseio.com"
  // لو فاضي "" الموقع هيشتغل محلياً (LocalStorage) فورًا بدون أي إعداد
  firebaseDbUrl: "",

  // مفتاح حماية إضافي اختياري للمدير لو فعّلت Firebase Rules مخصصة
  firebaseAuthParam: "",

  // بيانات الكافيه الأساسية
  brandName: "ON WAY",
  brandSub: "Coffee & More · أسيوط",
  slogan: "Always on your way",
  whatsappNumber: "201201111945",
  whatsappDisplay: "+20 120 111 1945",
  address: "150 شارع النيل، بجوار فندق أسيوطيل – أسيوط",
  socialHandle: "@OnWayCafeAssiut",
  deliveryFee: 15,
  minOrder: 50,
  deliveryZoneNote: "داخل مدينة أسيوط فقط",
  paymentNote: "الدفع عند الاستلام · هنأكد معاك الطلب على واتساب",
  storeOpen: true,
  closedMessage: "الكافيه مغلق حالياً، نستقبلكم قريباً في 150 شارع النيل!",
  promoBanner: "توصيل سريع داخل مدينة أسيوط بـ 15 ج.م فقط · الحد الأدنى للطلب 50 ج.م · أو استلم مجاناً من الفرع"
};
