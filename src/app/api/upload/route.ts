import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/current-user";

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "يجب تسجيل الدخول أولاً" }, { status: 401 });

    const apiKey = process.env.IMGBB_API_KEY;
    if (!apiKey) return NextResponse.json({ error: "إعداد رفع الصور غير مكتمل على الخادم" }, { status: 503 });

    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return NextResponse.json({ error: "اختر صورة أولاً" }, { status: 400 });
    if (!ALLOWED_TYPES.has(file.type)) return NextResponse.json({ error: "الصيغ المدعومة: JPG وPNG وWEBP وGIF" }, { status: 415 });
    if (file.size <= 0 || file.size > MAX_BYTES) return NextResponse.json({ error: "حجم الصورة يجب ألا يتجاوز 5 ميغابايت" }, { status: 413 });

    const upload = new FormData();
    upload.append("image", file, file.name);
    const response = await fetch(`https://api.imgbb.com/1/upload?key=${encodeURIComponent(apiKey)}`, {
      method: "POST",
      body: upload,
      signal: AbortSignal.timeout(20_000),
    });
    const result = await response.json();
    if (!response.ok || !result.success || !result.data?.url) {
      return NextResponse.json({ error: "فشل رفع الصورة إلى مزود التخزين" }, { status: 502 });
    }
    return NextResponse.json({ url: result.data.url });
  } catch (error) {
    console.error("Image upload error:", error);
    return NextResponse.json({ error: "حدث خطأ أثناء رفع الصورة" }, { status: 500 });
  }
}