import type { Product, ProductImage, ProductInventory } from '../types/saga'

export interface ProductVisualMeta {
  brand: string
  originalPrice: number
  rating: number
  soldCount: number
  imageUrl: string
  tags: string[]
  accentBg: string
}

const CATEGORY_BG: Record<string, string> = {
  PHONE: 'linear-gradient(135deg, #f8fafc 0%, #eef2ff 100%)',
  WATCH: 'linear-gradient(135deg, #fff7ed 0%, #fef3c7 100%)',
  HEADPHONE: 'linear-gradient(135deg, #f0fdfa 0%, #e0f2fe 100%)',
  MOUSE: 'linear-gradient(135deg, #f8fafc 0%, #ecfdf5 100%)',
  LAPTOP: 'linear-gradient(135deg, #f8fafc 0%, #eff6ff 100%)',
}

/**
 * Exact 3-image mapping per product model — mirrors backend ProductImageCatalog.java
 */
export function resolveModelImages(productName: string, category: string): ProductImage[] {
  const n = (productName || '').toLowerCase()
  const cat = (category || '').toUpperCase()

  const toList = (items: [string, string][]): ProductImage[] =>
    items.map(([imageUrl, caption], idx) => ({
      imageUrl,
      caption,
      displayOrder: idx + 1,
      primaryImage: idx === 0,
    }))

  // PHONE
  if (n.includes('iphone 16')) {
    return toList([
      ['https://cdn.dummyjson.com/product-images/smartphones/iphone-13-pro/1.webp', 'iPhone 16 Pro — Góc chính diện'],
      ['https://cdn.dummyjson.com/product-images/smartphones/iphone-13-pro/2.webp', 'iPhone 16 Pro — Cụm 3 camera Pro'],
      ['https://cdn.dummyjson.com/product-images/smartphones/iphone-13-pro/3.webp', 'iPhone 16 Pro — Thiết kế khung viền Titan'],
    ])
  }
  if (n.includes('iphone 15')) {
    return toList([
      ['https://thumb.wikimedia.org/wikipedia/commons/thumb/1/19/Apple_iPhone_15_Pro.jpg/960px-Apple_iPhone_15_Pro.jpg', 'iPhone 15 — Mặt sau Titan chính diện'],
      ['https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ae/IPhone_15_pro.png/960px-IPhone_15_pro.png', 'iPhone 15 — Thiết kế màn hình & viền'],
      ['https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e3/IPhone_15_pro_model.jpg/960px-IPhone_15_pro_model.jpg', 'iPhone 15 — Góc nghiêng thực tế'],
    ])
  }
  if (n.includes('samsung galaxy s24') || n.includes('samsung galaxy s25')) {
    return toList([
      ['https://thumb.wikimedia.org/wikipedia/commons/thumb/a/af/SAMSUNG_Galaxy_S24_Ultra_%283%29.jpg/960px-SAMSUNG_Galaxy_S24_Ultra_%283%29.jpg', 'Galaxy Ultra — Góc chính diện'],
      ['https://thumb.wikimedia.org/wikipedia/commons/thumb/5/54/SAMSUNG_Galaxy_S24_Ultra_%284%29.jpg/960px-SAMSUNG_Galaxy_S24_Ultra_%284%29.jpg', 'Galaxy Ultra — Hệ thống camera 200MP'],
      ['https://thumb.wikimedia.org/wikipedia/commons/thumb/9/90/SAMSUNG_Galaxy_S24_Ultra_%285%29.jpg/960px-SAMSUNG_Galaxy_S24_Ultra_%285%29.jpg', 'Galaxy Ultra — Khung viền & S-Pen'],
    ])
  }
  if (n.includes('samsung') || n.includes('galaxy z')) {
    return toList([
      ['https://cdn.dummyjson.com/product-images/smartphones/samsung-galaxy-s10/1.webp', 'Samsung Galaxy — Màn hình tràn viền'],
      ['https://cdn.dummyjson.com/product-images/smartphones/samsung-galaxy-s10/2.webp', 'Samsung Galaxy — Mặt lưng kính bóng'],
      ['https://cdn.dummyjson.com/product-images/smartphones/samsung-galaxy-s10/3.webp', 'Samsung Galaxy — Góc cạnh siêu mỏng'],
    ])
  }
  if (n.includes('oppo')) {
    return toList([
      ['https://cdn.dummyjson.com/product-images/smartphones/oppo-f19-pro-plus/1.webp', 'OPPO Find — Chính diện màn hình AMOLED'],
      ['https://cdn.dummyjson.com/product-images/smartphones/oppo-f19-pro-plus/2.webp', 'OPPO Find — Mặt lưng & cụm camera'],
      ['https://cdn.dummyjson.com/product-images/smartphones/oppo-f19-pro-plus/3.webp', 'OPPO Find — Thiết kế góc nghiêng'],
    ])
  }
  if (n.includes('xiaomi')) {
    return toList([
      ['https://cdn.dummyjson.com/product-images/smartphones/realme-xt/1.webp', 'Xiaomi Ultra — Chính diện màn hình'],
      ['https://cdn.dummyjson.com/product-images/smartphones/realme-xt/2.webp', 'Xiaomi Ultra — Cụm camera Leica'],
      ['https://cdn.dummyjson.com/product-images/smartphones/realme-xt/3.webp', 'Xiaomi Ultra — Khung viền kim loại'],
    ])
  }
  if (n.includes('pixel')) {
    return toList([
      ['https://cdn.dummyjson.com/product-images/smartphones/vivo-x21/1.webp', 'Google Pixel — Chính diện màn hình'],
      ['https://cdn.dummyjson.com/product-images/smartphones/vivo-x21/2.webp', 'Google Pixel — Thiết kế mặt lưng'],
      ['https://cdn.dummyjson.com/product-images/smartphones/vivo-x21/3.webp', 'Google Pixel — Góc cạnh tinh tế'],
    ])
  }
  if (n.includes('rog phone')) {
    return toList([
      ['https://cdn.dummyjson.com/product-images/smartphones/realme-x/1.webp', 'ROG Phone — Màn hình Gaming 165Hz'],
      ['https://cdn.dummyjson.com/product-images/smartphones/realme-x/2.webp', 'ROG Phone — Mặt lưng gaming'],
      ['https://cdn.dummyjson.com/product-images/smartphones/realme-x/3.webp', 'ROG Phone — Góc cạnh tản nhiệt'],
    ])
  }

  // WATCH
  if (n.includes('watch ultra')) {
    return toList([
      ['https://images.unsplash.com/photo-1434493789847-2f02dc6ca35d?auto=format&fit=crop&w=800&q=80', 'Apple Watch Ultra 2 — Mặt đồng hồ Titan 49mm'],
      ['https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&w=800&q=80', 'Apple Watch Ultra 2 — Góc nghiêng nút Action'],
      ['https://cdn.dummyjson.com/product-images/mobile-accessories/apple-watch-series-4-gold/2.webp', 'Apple Watch Ultra 2 — Chi tiết dây đeo thể thao'],
    ])
  }
  if (n.includes('apple watch')) {
    return toList([
      ['https://cdn.dummyjson.com/product-images/mobile-accessories/apple-watch-series-4-gold/1.webp', 'Apple Watch — Mặt kính OLED góc rộng'],
      ['https://cdn.dummyjson.com/product-images/mobile-accessories/apple-watch-series-4-gold/2.webp', 'Apple Watch — Chi tiết Digital Crown'],
      ['https://cdn.dummyjson.com/product-images/mobile-accessories/apple-watch-series-4-gold/3.webp', 'Apple Watch — Tổng thể dây đeo'],
    ])
  }
  if (n.includes('garmin')) {
    return toList([
      ['https://cdn.dummyjson.com/product-images/mens-watches/rolex-submariner-watch/1.webp', 'Garmin Thể Thao — Mặt đồng hồ GPS'],
      ['https://cdn.dummyjson.com/product-images/mens-watches/rolex-submariner-watch/2.webp', 'Garmin Thể Thao — Viền Bezel chống va đập'],
      ['https://cdn.dummyjson.com/product-images/mens-watches/rolex-submariner-watch/3.webp', 'Garmin Thể Thao — Thiết kế đeo tay'],
    ])
  }
  if (cat === 'WATCH') {
    return toList([
      ['https://cdn.dummyjson.com/product-images/mens-watches/rolex-cellini-date-black-dial/1.webp', 'Smartwatch Mặt Tròn — Thiết kế cổ điển'],
      ['https://cdn.dummyjson.com/product-images/mens-watches/rolex-cellini-date-black-dial/2.webp', 'Smartwatch Mặt Tròn — Chi tiết nút bấm'],
      ['https://cdn.dummyjson.com/product-images/mens-watches/rolex-cellini-date-black-dial/3.webp', 'Smartwatch Mặt Tròn — Dây đeo cao cấp'],
    ])
  }

  // HEADPHONE
  if (n.includes('airpods max')) {
    return toList([
      ['https://cdn.dummyjson.com/product-images/mobile-accessories/apple-airpods-max-silver/1.webp', 'AirPods Max — Chụp tai nhôm nguyên khối'],
      ['https://images.unsplash.com/photo-1613040809024-b4ef7ba99bc3?auto=format&fit=crop&w=800&q=80', 'AirPods Max — Góc nghiêng khung lưới'],
      ['https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?auto=format&fit=crop&w=800&q=80', 'AirPods Max — Chi tiết đệm tai êm ái'],
    ])
  }
  if (n.includes('airpods')) {
    return toList([
      ['https://cdn.dummyjson.com/product-images/mobile-accessories/apple-airpods/1.webp', 'AirPods — Tai nghe & hộp sạc MagSafe'],
      ['https://cdn.dummyjson.com/product-images/mobile-accessories/apple-airpods/2.webp', 'AirPods — Thiết kế công thái học'],
      ['https://cdn.dummyjson.com/product-images/mobile-accessories/apple-airpods/3.webp', 'AirPods — Hộp sạc USB-C nhỏ gọn'],
    ])
  }
  if (n.includes('beats') || n.includes('wf-1000xm5')) {
    return toList([
      ['https://cdn.dummyjson.com/product-images/mobile-accessories/beats-flex-wireless-earphones/1.webp', 'Tai nghe In-Ear Wireless — Chính diện'],
      ['https://images.unsplash.com/photo-1600294037681-c80b4cb5b434?auto=format&fit=crop&w=800&q=80', 'Tai nghe In-Ear Wireless — Chi tiết củ tai'],
      ['https://cdn.dummyjson.com/product-images/mobile-accessories/apple-airpods/2.webp', 'Tai nghe In-Ear Wireless — Góc nghiêng'],
    ])
  }
  if (cat === 'HEADPHONE') {
    return toList([
      ['https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?auto=format&fit=crop&w=800&q=80', 'Tai nghe Chụp Tai ANC — Góc chính diện'],
      ['https://images.unsplash.com/photo-1613040809024-b4ef7ba99bc3?auto=format&fit=crop&w=800&q=80', 'Tai nghe Chụp Tai ANC — Thiết kế headband'],
      ['https://cdn.dummyjson.com/product-images/mobile-accessories/apple-airpods-max-silver/1.webp', 'Tai nghe Chụp Tai ANC — Chi tiết earcup'],
    ])
  }

  // MOUSE
  if (n.includes('logitech')) {
    return toList([
      ['https://thumb.wikimedia.org/wikipedia/commons/thumb/d/da/Logitech_MX_Master_3S_HS05.jpg/960px-Logitech_MX_Master_3S_HS05.jpg', 'Logitech — Góc chính diện công thái học'],
      ['https://thumb.wikimedia.org/wikipedia/commons/thumb/b/bc/Logitech_MX_Master_3S_HS11.jpg/960px-Logitech_MX_Master_3S_HS11.jpg', 'Logitech — Con lăn điện từ MagSpeed & nút phụ'],
      ['https://thumb.wikimedia.org/wikipedia/commons/thumb/2/28/2017_Mysz_komputerowa_Logitech_MX_Master.jpg/960px-2017_Mysz_komputerowa_Logitech_MX_Master.jpg', 'Logitech — Góc nghiêng kê ngón cái'],
    ])
  }
  if (n.includes('apple magic mouse')) {
    return toList([
      ['https://images.unsplash.com/photo-1527814050087-3793815479db?auto=format&fit=crop&w=800&q=80', 'Apple Magic Mouse — Bề mặt cảm ứng Multi-Touch'],
      ['https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=800&q=80', 'Apple Magic Mouse — Thiết kế siêu mỏng tối giản'],
      ['https://thumb.wikimedia.org/wikipedia/commons/thumb/d/da/Logitech_MX_Master_3S_HS05.jpg/960px-Logitech_MX_Master_3S_HS05.jpg', 'Apple Magic Mouse — Trải nghiệm trên bàn làm việc'],
    ])
  }
  if (cat === 'MOUSE') {
    return toList([
      ['https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?auto=format&fit=crop&w=800&q=80', 'Chuột Gaming Wireless — Góc chính diện LED'],
      ['https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=800&q=80', 'Chuột Gaming Wireless — Thiết kế siêu nhẹ'],
      ['https://images.unsplash.com/photo-1527814050087-3793815479db?auto=format&fit=crop&w=800&q=80', 'Chuột Gaming Wireless — Góc cạnh phím bấm'],
    ])
  }

  // LAPTOP
  if (n.includes('macbook')) {
    return toList([
      ['https://cdn.dummyjson.com/product-images/laptops/apple-macbook-pro-14-inch-space-grey/1.webp', 'MacBook — Màn hình Liquid Retina chính diện'],
      ['https://cdn.dummyjson.com/product-images/laptops/apple-macbook-pro-14-inch-space-grey/2.webp', 'MacBook — Bàn phím Magic Keyboard & Trackpad'],
      ['https://cdn.dummyjson.com/product-images/laptops/apple-macbook-pro-14-inch-space-grey/3.webp', 'MacBook — Khung nhôm nguyên khối siêu mỏng'],
    ])
  }
  if (n.includes('dell xps')) {
    return toList([
      ['https://cdn.dummyjson.com/product-images/laptops/new-dell-xps-13-9300-laptop/1.webp', 'Dell XPS — Màn hình InfinityEdge viền siêu mỏng'],
      ['https://cdn.dummyjson.com/product-images/laptops/new-dell-xps-13-9300-laptop/2.webp', 'Dell XPS — Góc nghiêng vỏ nhôm CNC'],
      ['https://cdn.dummyjson.com/product-images/laptops/new-dell-xps-13-9300-laptop/3.webp', 'Dell XPS — Tổng thể bàn phím & chiếu nghỉ tay'],
    ])
  }
  if (n.includes('asus') || n.includes('rog')) {
    return toList([
      ['https://cdn.dummyjson.com/product-images/laptops/asus-zenbook-pro-dual-screen-laptop/1.webp', 'ASUS — Màn hình độ phân giải cao'],
      ['https://cdn.dummyjson.com/product-images/laptops/asus-zenbook-pro-dual-screen-laptop/2.webp', 'ASUS — Thiết kế bản lề & bàn phím'],
      ['https://cdn.dummyjson.com/product-images/laptops/asus-zenbook-pro-dual-screen-laptop/3.webp', 'ASUS — Góc nghiêng cổng kết nối'],
    ])
  }
  if (n.includes('thinkpad') || n.includes('lenovo')) {
    return toList([
      ['https://cdn.dummyjson.com/product-images/laptops/lenovo-yoga-920/1.webp', 'Lenovo — Góc chính diện màn hình'],
      ['https://cdn.dummyjson.com/product-images/laptops/lenovo-yoga-920/2.webp', 'Lenovo — Bản lề linh hoạt & khung máy'],
      ['https://cdn.dummyjson.com/product-images/laptops/lenovo-yoga-920/3.webp', 'Lenovo — Góc nghiêng siêu mỏng nhẹ'],
    ])
  }

  return toList([
    ['https://cdn.dummyjson.com/product-images/laptops/huawei-matebook-x-pro/1.webp', 'Ultrabook AI — Chính diện màn hình'],
    ['https://cdn.dummyjson.com/product-images/laptops/huawei-matebook-x-pro/2.webp', 'Ultrabook AI — Thiết kế vỏ kim loại'],
    ['https://cdn.dummyjson.com/product-images/laptops/huawei-matebook-x-pro/3.webp', 'Ultrabook AI — Bàn phím & cổng kết nối'],
  ])
}

export function getProductGallery(product: Product): ProductImage[] {
  if (product.images && product.images.length > 0) {
    return [...product.images].sort((a, b) => a.displayOrder - b.displayOrder)
  }
  return resolveModelImages(product.name, product.category)
}

export function getPrimaryImage(product: Product): string {
  const gallery = getProductGallery(product)
  const primary = gallery.find((g) => g.primaryImage) || gallery[0]
  return primary?.imageUrl || 'https://cdn.dummyjson.com/product-images/smartphones/iphone-13-pro/1.webp'
}

function hashCode(str: string): number {
  let h = 0
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) | 0
  }
  return Math.abs(h)
}

function detectBrand(name: string): string {
  const n = name.toLowerCase()
  if (n.includes('iphone') || n.includes('apple') || n.includes('airpods') || n.includes('macbook')) return 'Apple'
  if (n.includes('samsung') || n.includes('galaxy')) return 'Samsung'
  if (n.includes('sony')) return 'Sony'
  if (n.includes('logitech')) return 'Logitech'
  if (n.includes('razer')) return 'Razer'
  if (n.includes('garmin')) return 'Garmin'
  if (n.includes('xiaomi')) return 'Xiaomi'
  if (n.includes('oppo')) return 'OPPO'
  if (n.includes('pixel')) return 'Google'
  if (n.includes('asus') || n.includes('rog')) return 'ASUS'
  if (n.includes('dell')) return 'Dell'
  if (n.includes('thinkpad') || n.includes('lenovo')) return 'Lenovo'
  if (n.includes('hp ')) return 'HP'
  if (n.includes('msi')) return 'MSI'
  if (n.includes('bose')) return 'Bose'
  if (n.includes('sennheiser')) return 'Sennheiser'
  if (n.includes('marshall')) return 'Marshall'
  if (n.includes('jbl')) return 'JBL'
  if (n.includes('beats')) return 'Beats'
  if (n.includes('keychron')) return 'Keychron'
  if (n.includes('pulsar')) return 'Pulsar'
  if (n.includes('steelseries')) return 'SteelSeries'
  if (n.includes('huawei')) return 'Huawei'
  return 'TechStore'
}

export function getProductMeta(product: Product): ProductVisualMeta {
  const h = hashCode(product.productCode)
  const discountRate = 0.08 + (h % 12) / 100
  return {
    brand: detectBrand(product.name),
    originalPrice: Math.round(product.price * (1 + discountRate)),
    rating: Number((4.6 + (h % 4) * 0.1).toFixed(1)),
    soldCount: 25 + (h % 420),
    imageUrl: getPrimaryImage(product),
    tags: product.specs.split('·').slice(0, 3).map((s) => s.trim()),
    accentBg: CATEGORY_BG[product.category] || CATEGORY_BG.PHONE,
  }
}

export function getDiscountPercent(price: number, originalPrice: number): number {
  if (!originalPrice || originalPrice <= price) return 0
  return Math.round(((originalPrice - price) / originalPrice) * 100)
}

export function formatReleaseDate(iso?: string): string {
  if (!iso) return '2025'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString('vi-VN', { month: '2-digit', year: 'numeric' })
}

function buildDemoCatalog500(): { products: Product[]; inventory: ProductInventory[] } {
  const now = new Date().toISOString()
  const baseProducts: Omit<Product, 'images'>[] = [
    {
      productCode: 'IPHONE-16',
      name: 'iPhone 16 Pro 256GB Titan Sa Mạc',
      category: 'PHONE',
      price: 1249,
      description: 'Chip A18 Pro siêu mạnh, nút Camera Control mới, màn hình 6.3" ProMotion 120Hz.',
      specs: '6.3" OLED 120Hz · Chip A18 Pro · 256GB · Camera 48MP Fusion',
      badge: 'Mới ra mắt',
      releaseDate: '2025-09-20',
    },
    {
      productCode: 'IPHONE-15',
      name: 'iPhone 15 Pro Max 256GB Titan Tự Nhiên',
      category: 'PHONE',
      price: 1149,
      description: 'Khung Titan chuẩn hàng không vũ trụ, ống kính Telephoto 5x, chip A17 Pro.',
      specs: '6.7" Super Retina XDR · Chip A17 Pro · 256GB · USB-C 10Gbps',
      badge: 'Bán chạy',
      releaseDate: '2024-09-22',
    },
    {
      productCode: 'SAMSUNG-S24',
      name: 'Samsung Galaxy S24 Ultra 5G 256GB',
      category: 'PHONE',
      price: 1099,
      description: 'Quyền năng Galaxy AI, khung viền Titan, bút S-Pen tích hợp, camera 200MP.',
      specs: '6.8" QHD+ 120Hz · Snapdragon 8 Gen 3 · Camera 200MP · Pin 5000mAh',
      badge: 'Giảm sâu',
      releaseDate: '2024-01-31',
    },
    {
      productCode: 'WATCH-ULTRA2',
      name: 'Apple Watch Ultra 2 GPS + Cellular 49mm',
      category: 'WATCH',
      price: 799,
      description: 'Vỏ Titan siêu bền, màn hình 3000 nits sáng nhất, pin lên đến 72 giờ chế độ tiết kiệm.',
      specs: '49mm Titan · Chip S9 SiP · Chống nước 100m · GPS băng tần kép',
      badge: 'Flagship',
      releaseDate: '2025-09-15',
    },
    {
      productCode: 'WATCH-S10',
      name: 'Apple Watch Series 10 46mm Nhôm Đen Bóng',
      category: 'WATCH',
      price: 429,
      description: 'Thiết kế mỏng nhất từ trước đến nay, màn hình OLED góc rộng, sạc nhanh 30 phút đạt 80%.',
      specs: '46mm · Chip S10 · Đo ECG & Nhịp tim · Chống nước 50m',
      badge: 'Mới',
      releaseDate: '2025-09-20',
    },
    {
      productCode: 'AIRPODS-PRO',
      name: 'Apple AirPods Pro 2 (USB-C) MagSafe',
      category: 'HEADPHONE',
      price: 229,
      description: 'Chống ồn chủ động gấp 2 lần, âm thanh thích ứng, tìm chính xác qua chip U1.',
      specs: 'Chip H2 · ANC chủ động · Chống bụi nước IP54 · Pin 30 giờ',
      badge: 'Phổ biến',
      releaseDate: '2024-10-12',
    },
    {
      productCode: 'AIRPODS-MAX',
      name: 'Apple AirPods Max USB-C Midnight',
      category: 'HEADPHONE',
      price: 529,
      description: 'Âm thanh Hi-Fi chuẩn phòng thu, chụp tai nhôm nguyên khối, âm thanh không gian cá nhân hóa.',
      specs: 'Driver 40mm · Chống ồn ANC · Lossless USB-C · Pin 20 giờ',
      badge: 'Cao cấp',
      releaseDate: '2025-03-18',
    },
    {
      productCode: 'SONY-XM5',
      name: 'Tai nghe Sony WH-1000XM5 Chống Ồn',
      category: 'HEADPHONE',
      price: 329,
      description: 'Hệ thống 8 micro chống ồn hàng đầu phân khúc, hỗ trợ LDAC Hi-Res Audio Wireless.',
      specs: 'Driver 30mm · Pin 30 giờ · Sạc 3 phút nghe 3 giờ · Multipoint',
      badge: 'Giảm sâu',
      releaseDate: '2024-05-10',
    },
    {
      productCode: 'LOGI-MX3S',
      name: 'Chuột Không Dây Logitech MX Master 3S',
      category: 'MOUSE',
      price: 99,
      description: 'Cảm biến 8000 DPI di trên mặt kính, con lăn điện từ MagSpeed, click yên tĩnh Quiet Clicks.',
      specs: '8000 DPI · Bluetooth / Bolt · Pin 70 ngày · Sạc USB-C',
      badge: 'Best Seller',
      releaseDate: '2024-06-15',
    },
    {
      productCode: 'RAZER-VIPER',
      name: 'Chuột Gaming Razer Viper V3 Pro Không Dây',
      category: 'MOUSE',
      price: 149,
      description: 'Siêu nhẹ chỉ 54g, cảm biến Focus Pro 35K Gen-2, Polling Rate 8000Hz chuyên Esport.',
      specs: '54g · 35,000 DPI · Switch Quang Gen-3 · Pin 95 giờ',
      badge: 'Gaming',
      releaseDate: '2025-04-22',
    },
    {
      productCode: 'APPLE-MOUSE',
      name: 'Chuột Apple Magic Mouse 3 USB-C',
      category: 'MOUSE',
      price: 89,
      description: 'Bề mặt Multi-Touch cảm ứng vuốt đa điểm mượt mà cho macOS, pin sạc dùng hơn 1 tháng.',
      specs: 'Multi-Touch · Bluetooth · Cổng USB-C · Tối ưu macOS',
      badge: 'Chính hãng',
      releaseDate: '2024-11-08',
    },
    {
      productCode: 'MACBOOK-M3',
      name: 'MacBook Pro 14" M3 16GB/512GB',
      category: 'LAPTOP',
      price: 1899,
      description: 'Hiệu năng mạnh mẽ cho lập trình & sáng tạo nội dung, màn hình Liquid Retina XDR 120Hz.',
      specs: 'Chip Apple M3 · RAM 16GB · SSD 512GB · Pin 22 giờ',
      badge: 'Trả góp 0%',
      releaseDate: '2025-02-14',
    },
  ]

  const products: Product[] = baseProducts.map((p) => ({
    ...p,
    images: resolveModelImages(p.name, p.category),
  }))

  const inventory: ProductInventory[] = [
    { productCode: 'IPHONE-16', productName: 'iPhone 16 Pro 256GB Titan Sa Mạc', availableStock: 6, updatedAt: now },
    { productCode: 'IPHONE-15', productName: 'iPhone 15 Pro Max 256GB Titan Tự Nhiên', availableStock: 5, updatedAt: now },
    { productCode: 'SAMSUNG-S24', productName: 'Samsung Galaxy S24 Ultra 5G 256GB', availableStock: 4, updatedAt: now },
    { productCode: 'WATCH-ULTRA2', productName: 'Apple Watch Ultra 2 GPS + Cellular 49mm', availableStock: 3, updatedAt: now },
    { productCode: 'WATCH-S10', productName: 'Apple Watch Series 10 46mm Nhôm Đen Bóng', availableStock: 8, updatedAt: now },
    { productCode: 'AIRPODS-PRO', productName: 'Apple AirPods Pro 2 (USB-C) MagSafe', availableStock: 12, updatedAt: now },
    { productCode: 'AIRPODS-MAX', productName: 'Apple AirPods Max USB-C Midnight', availableStock: 3, updatedAt: now },
    { productCode: 'SONY-XM5', productName: 'Tai nghe Sony WH-1000XM5 Chống Ồn', availableStock: 6, updatedAt: now },
    { productCode: 'LOGI-MX3S', productName: 'Chuột Không Dây Logitech MX Master 3S', availableStock: 15, updatedAt: now },
    { productCode: 'RAZER-VIPER', productName: 'Chuột Gaming Razer Viper V3 Pro Không Dây', availableStock: 7, updatedAt: now },
    { productCode: 'APPLE-MOUSE', productName: 'Chuột Apple Magic Mouse 3 USB-C', availableStock: 9, updatedAt: now },
    { productCode: 'MACBOOK-M3', productName: 'MacBook Pro 14" M3 16GB/512GB', availableStock: 2, updatedAt: now },
  ]

  const specsByCat = [
    {
      cat: 'PHONE',
      count: 97,
      models: ['iPhone 16', 'iPhone 15 Plus', 'Samsung Galaxy S25', 'Samsung Galaxy Z Flip 6', 'Xiaomi 14 Ultra', 'OPPO Find X8 Pro', 'Google Pixel 9 Pro', 'ASUS ROG Phone 8'],
      variants: ['128GB', '256GB', '512GB', '1TB'],
      colors: ['Đen', 'Trắng', 'Titan', 'Xanh'],
      minPrice: 499,
      maxPrice: 1499,
    },
    {
      cat: 'WATCH',
      count: 98,
      models: ['Apple Watch Series 10', 'Apple Watch Series 9', 'Apple Watch SE 2', 'Apple Watch Ultra 2', 'Samsung Galaxy Watch 7', 'Garmin Fenix 8', 'Garmin Forerunner 965', 'Huawei Watch GT 5 Pro'],
      variants: ['41mm', '42mm', '44mm', '46mm', '49mm'],
      colors: ['GPS', 'LTE', 'Titan', 'Thép'],
      minPrice: 199,
      maxPrice: 899,
    },
    {
      cat: 'HEADPHONE',
      count: 97,
      models: ['AirPods 4 ANC', 'AirPods Pro 2', 'Sony WF-1000XM5', 'Bose QuietComfort Ultra', 'Sennheiser Momentum 4', 'Marshall Major V', 'JBL Tour One M2', 'Beats Studio Pro'],
      variants: ['USB-C', 'Bluetooth 5.3', 'Hi-Res', 'ANC Pro'],
      colors: ['Đen', 'Bạc', 'Kem', 'Xanh Navy'],
      minPrice: 79,
      maxPrice: 549,
    },
    {
      cat: 'MOUSE',
      count: 97,
      models: ['Logitech G Pro X Superlight 2', 'Logitech MX Anywhere 3S', 'Logitech Lift Vertical', 'Razer DeathAdder V3 Pro', 'Razer Basilisk V3 Pro', 'Keychron M3 Mini', 'Pulsar X2V2', 'SteelSeries Aerox 5'],
      variants: ['8K Wireless', 'Bluetooth', 'Silent', 'Pro Edition'],
      colors: ['Đen', 'Trắng', 'Xám', 'Hồng'],
      minPrice: 39,
      maxPrice: 189,
    },
    {
      cat: 'LAPTOP',
      count: 99,
      models: ['MacBook Air 15" M3', 'MacBook Pro 16" M4 Pro', 'Dell XPS 14 OLED', 'ThinkPad X1 Carbon Gen 12', 'ASUS ROG Zephyrus G16', 'HP Spectre x360 14', 'Lenovo Yoga Pro 9i', 'MSI Prestige 16 AI'],
      variants: ['16GB/512GB', '16GB/1TB', '32GB/1TB', '36GB/2TB'],
      colors: ['Bạc', 'Xám Đen', 'Xanh Đêm', 'Bạch Kim'],
      minPrice: 899,
      maxPrice: 2899,
    },
  ]

  const badges = ['Mới ra mắt', 'Bán chạy', 'Trả góp 0%', 'Giảm sâu', 'Chính hãng']
  const baseMs = new Date('2026-12-01T00:00:00Z').getTime()

  for (const cfg of specsByCat) {
    for (let i = 1; i <= cfg.count; i++) {
      const code = `${cfg.cat}-${String(i).padStart(3, '0')}`
      const model = cfg.models[(i - 1) % cfg.models.length]
      const variant = cfg.variants[(i - 1) % cfg.variants.length]
      const color = cfg.colors[(i - 1) % cfg.colors.length]
      const name = `${model} ${variant} (${color})`
      const price = cfg.minPrice + ((i * 37) % Math.max(1, cfg.maxPrice - cfg.minPrice))
      const rel = new Date(baseMs - i * 11 * 86400000).toISOString().slice(0, 10)
      const badge = badges[i % badges.length]

      products.push({
        productCode: code,
        name,
        category: cfg.cat,
        price,
        description: `Phiên bản chính hãng ${name} thiết kế hiện đại, hiệu năng ổn định, bảo hành 12 tháng.`,
        specs: `${variant} · Màu ${color} · Ra mắt ${rel.slice(0, 4)} · Chính hãng`,
        badge,
        releaseDate: rel,
        images: resolveModelImages(name, cfg.cat),
      })
      inventory.push({
        productCode: code,
        productName: name,
        availableStock: 2 + ((i * 7) % 24),
        updatedAt: now,
      })
    }
  }

  return { products, inventory }
}

const GENERATED = buildDemoCatalog500()
export const DEMO_CATALOG_PRODUCTS: Product[] = GENERATED.products

export function createInitialDemoInventoryList(): ProductInventory[] {
  return GENERATED.inventory.map((i) => ({ ...i }))
}
