// src/app/api/upload/route.ts
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const { image } = await request.json();
    
    // تنظيف الصورة من أي بادئات base64 غير ضرورية
    let cleanImage = image;
    if (image.includes(",")) {
      cleanImage = image.split(",")[1];
    }

    const formData = new FormData();
    formData.append("image", cleanImage);
    
    // ✅ مفتاحك الخاص مدمج مباشرة في الكود
    formData.append("key", "eeee24e11a15f32282c50ddef3ee5c67"); 

    const res = await fetch("https://api.imgbb.com/1/upload", {
      method: "POST",
      body: formData,
    });

    const data = await res.json();

    if (data.success && data.data?.url) {
      return NextResponse.json({ url: data.data.url });
    } else {
      console.error("ImgBB Error:", data);
      return NextResponse.json({ 
        error: data.error?.message || "فشل رفع الصورة" 
      }, { status: 500 });
    }
  } catch (error) {
    console.error("Upload Server Error:", error);
    return NextResponse.json({ error: "خطأ داخلي في الخادم" }, { status: 500 });
  }
}