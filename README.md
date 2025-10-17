
"prisma": {
    "seed": "npx tsc prisma/seed.ts --outDir prisma/dist --module commonjs --target ES2020 && node prisma/dist/seed.js"
  },

npx prisma db seed 








ตอนที่ 1: เข้าไปใน Container
รันคำสั่งเดิมเพื่อเข้าไปทำงานใน container ครับ:
Bash

docker exec -it nextjs-app /bin/sh
ขั้นตอนที่ 2: "แปล" ไฟล์ Seed ด้วยคำสั่งที่ถูกต้อง (คำสั่งใหม่)
เมื่อเข้ามาใน container แล้ว ให้รันคำสั่งใหม่นี้ครับ:
Bash

npx tsc prisma/seed.ts --outDir prisma/dist --module commonjs --target ES2020
    • การเปลี่ยนแปลงสำคัญ: เราได้เพิ่ม --target ES2020 เข้าไป
ขั้นตอนที่ 3: "รัน" ไฟล์ JavaScript ที่แปลเสร็จแล้ว
รันคำสั่งเดิมเพื่อ execute ไฟล์ที่แปลเสร็จแล้ว:
Bash

node prisma/dist/seed.js











This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
