import os
from PIL import Image

input_path = r"C:\Users\hlava\Documents\AI\GPN_Zrychleni_auta\public\car.jpg"
output_path = r"C:\Users\hlava\Documents\AI\GPN_Zrychleni_auta\public\car.png"

if os.path.exists(input_path):
    img = Image.open(input_path).convert("RGBA")
    datas = img.getdata()
    newData = []
    for item in datas:
        # white or near white
        if item[0] > 230 and item[1] > 230 and item[2] > 230:
            newData.append((255, 255, 255, 0))
        else:
            newData.append(item)
    img.putdata(newData)
    img.save(output_path, "PNG")
    print("Background removed and saved as car.png")
else:
    print("car.jpg not found")
