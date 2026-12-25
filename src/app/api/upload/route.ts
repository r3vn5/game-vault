// src/app/api/upload/route.ts
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const { image } = await request.json();
    
    // تحويل الصورة من base64 إلى تنسيق يقبله ImgBB
    const base64Data = image.split(",")[1]; 
    
    const formData = new FormData();
    formData.append("image", base64Data);
    // ⚠️ استبدل هذا المفتاح بمفتاحك الخاص من https://api.imgbb.com/ للحصول على استقرار أفضل
    formData.append("key", "95e2a7800d9f1d4c6b8f1a2e3d4c5b6a"); 

    const res = await fetch("https://api.imgbb.com/1/upload", {
      method: "POST",
      body: formData,
    });

    const data = await res.json();

    if (data.success) {
      return NextResponse.json({ url: data.data.url });
    } else {
      console.error("ImgBB Error:", data);
      return NextResponse.json({ error: "فشل رفع الصورة" }, { status: 500 });
    }
  } catch (error) {
    console.error("Upload API Error:", error);
    return NextResponse.json({ error: "خطأ داخلي في الخادم" }, { status: 500 });
  }
}