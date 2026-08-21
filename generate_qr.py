import os
import qrcode
# pyrefly: ignore [missing-import]
from PIL import Image

def generate_qr():
    os.makedirs('static/images', exist_ok=True)
    
    qr = qrcode.QRCode(
        version=1,
        error_correction=qrcode.constants.ERROR_CORRECT_H,
        box_size=10,
        border=3,
    )
    # URL to download the APK
    qr.add_data("http://10.53.41.209:5000/download/apk")
    qr.make(fit=True)

    # Create image with custom colors
    img = qr.make_image(fill_color="#d90429", back_color="#0b0f19").convert("RGB")
    
    out_path = "static/images/qr-download.png"
    img.save(out_path)
    print(f"QR Code successfully saved to {out_path}")

if __name__ == "__main__":
    generate_qr()
