#!/usr/bin/env python3
"""Menyesuaikan proyek Android hasil `npx cap add android`: izin, saluran notifikasi, ikon, nomor versi."""
import os, re, shutil, subprocess, sys

A = "android"
run = os.environ.get("GITHUB_RUN_NUMBER", "1")

# 1) google-services.json untuk Firebase (FCM)
shutil.copy("google-services.json", f"{A}/app/google-services.json")

# 2) AndroidManifest: izin kamera, mikrofon, notifikasi
mf = f"{A}/app/src/main/AndroidManifest.xml"
x = open(mf, encoding="utf-8").read()
perms = [
    "android.permission.INTERNET", "android.permission.CAMERA", "android.permission.RECORD_AUDIO",
    "android.permission.MODIFY_AUDIO_SETTINGS", "android.permission.POST_NOTIFICATIONS", "android.permission.VIBRATE",
    "android.permission.ACCESS_NETWORK_STATE", "android.permission.WAKE_LOCK",
]
add = ""
for p in perms:
    if p not in x:
        add += f'    <uses-permission android:name="{p}" />\n'
for f in ("android.hardware.camera", "android.hardware.microphone"):
    if f not in x:
        add += f'    <uses-feature android:name="{f}" android:required="false" />\n'
x = x.replace("</manifest>", add + "</manifest>") if add else x
meta = '<meta-data android:name="com.google.firebase.messaging.default_notification_channel_id" android:value="elite_default" />'
if "default_notification_channel_id" not in x:
    x = x.replace("</application>", f"        {meta}\n    </application>")
if "default_notification_icon" not in x:
    x = x.replace("</application>",
        '        <meta-data android:name="com.google.firebase.messaging.default_notification_icon" android:resource="@drawable/ic_stat_icon" />\n'
        '        <meta-data android:name="com.google.firebase.messaging.default_notification_color" android:resource="@color/es_red" />\n    </application>')
open(mf, "w", encoding="utf-8").write(x)

# 3) Nomor versi naik otomatis di setiap build
bg = f"{A}/app/build.gradle"
g = open(bg, encoding="utf-8").read()
g = re.sub(r"versionCode\s+\d+", f"versionCode {run}", g)
g = re.sub(r'versionName\s+"[^"]*"', f'versionName "1.0.{run}"', g)
open(bg, "w", encoding="utf-8").write(g)

# 4) Ikon aplikasi dari icon.png (PNG biasa, tanpa ikon adaptif)
sizes = {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}
res = f"{A}/app/src/main/res"
for d in os.listdir(res):
    if d.startswith("mipmap-anydpi"):
        shutil.rmtree(f"{res}/{d}")
for k, px in sizes.items():
    d = f"{res}/mipmap-{k}"
    os.makedirs(d, exist_ok=True)
    for n in ("ic_launcher.png", "ic_launcher_round.png", "ic_launcher_foreground.png"):
        subprocess.check_call(["convert", "icon.png", "-resize", f"{px}x{px}", f"{d}/{n}"])

# 5) Ikon kecil notifikasi: huruf "es" putih di atas latar transparan (Android mewarnai dengan es_red)
os.makedirs(f"{res}/values", exist_ok=True)
open(f"{res}/values/es_colors.xml", "w", encoding="utf-8").write('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="es_red">#B31F24</color>\n</resources>\n')
for k, px in {"mdpi": 24, "hdpi": 36, "xhdpi": 48, "xxhdpi": 72, "xxxhdpi": 96}.items():
    d = f"{res}/drawable-{k}"
    os.makedirs(d, exist_ok=True)
    inner = round(px * 0.86)
    subprocess.check_call(["convert", "icon.png", "-colorspace", "Gray", "-threshold", "72%", "-resize", f"{inner}x{inner}", "-background", "black", "-gravity", "center", "-extent", f"{px}x{px}", "mask_tmp.png"])
    subprocess.check_call(["convert", "-size", f"{px}x{px}", "xc:white", "mask_tmp.png", "-alpha", "off", "-compose", "CopyOpacity", "-composite", f"PNG32:{d}/ic_stat_icon.png"])
os.remove("mask_tmp.png")
print("patch selesai, versionCode", run)
