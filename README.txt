SoleX store + admin portal (runs on your computer)

REQUIREMENT: Node.js (LTS) from https://nodejs.org

START
  Windows:  double-click start-windows.bat
  Mac:      open Terminal in this folder, run:  node server.js
            (or double-click start-mac-linux.command)

ADDRESSES
  Store:  http://localhost:3000
  Admin:  http://localhost:3000/admin
  Stop:   press Ctrl+C in the terminal window

ADMIN PASSWORD
  Default is admin123. Change it now: open data/admin-password.txt, type a new
  password, save, then restart. (Or set the ADMIN_PASSWORD environment variable.)

WHAT THE ADMIN CAN DO
  - PHOTOS tab: drop many shoe photos at once. Name each file after the shoe
    (e.g. nike-air-force-1.jpg) and it is matched automatically; check the
    matches, then click Upload. You can also add, change or remove one shoe's
    photo from its card. A bar shows how many shoes still need a photo.
  - Tip: photos on a plain white or transparent background look best.
  - Add, edit and delete shoes (brand, model, category, MRP, price)
  - Upload a photo for each shoe (resized automatically)
  - Mark a shoe out of stock, or hide it from the store
  - See orders placed on the store and update their status
  Everything is saved in the data/ folder (products.json, orders.json) and
  uploaded photos in images/. Back up those two places to keep your work.

NOTES
  - Photos you drop straight into the images/ folder named like nike-air-force-1-07.webp
    are picked up automatically (same name rule as before).
  - This is for your own computer only (it listens on localhost).
  - Payments are a demo: no money is taken. Razorpay can be connected later.
  - Opening index.html by double-click still works as a plain demo,
    but the admin portal needs the server running.

HOMEPAGE SLIDER AND SALE BANNER
  The big slider at the top of the store and the Festive sale banner show your
  uploaded shoe photos (up to 5 shoes, in the order they appear in the admin).
  Until you upload photos they show the drawn demo shoes. Photos with a plain
  white background and some empty space around the shoe look best.
