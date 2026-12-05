/**
 * AssetManifest: Transparent Urban 3D Asset Manifest for REAL WORLD - Da Nang City
 * Clearly catalogs all active procedural PBR models, loaded GLBs, and assets pending expansion.
 * Adheres strictly to the principle of transparency: no faking missing external assets.
 */

export interface AssetSlot {
  id: string;
  name: string;
  category: 'landmark' | 'building' | 'street_prop' | 'foliage' | 'vehicle';
  status: 'active_procedural_pbr' | 'glb_loaded' | 'pending_asset';
  currentRepresentation: string;
  recommendedSpec: {
    dimensions: string; // e.g. "18m x 18m x 15m"
    targetTriangles: string; // e.g. "2,000 - 8,000 tris"
    textureMaps: string[]; // e.g. ["Albedo 2K", "Normal Map", "Roughness/Metalness PBR"]
    description: string;
  };
  customGlbSource?: string;
}

export const URBAN_ASSET_MANIFEST: AssetSlot[] = [
  // --- 1. LANDMARKS ---
  {
    id: 'landmark_dragon_bridge',
    name: 'Cầu Rồng Đà Nẵng (Toàn thể kết cấu vòm rồng thép)',
    category: 'landmark',
    status: 'active_procedural_pbr',
    currentRepresentation: 'Mô hình vòm thép parabol procedural PBR + 5 nhịp sóng + vỉa hè 4 làn + dải LED',
    recommendedSpec: {
      dimensions: '160m x 18m x 22m',
      targetTriangles: '15,000 - 35,000 tris',
      textureMaps: ['Yellow Gold Metallic PBR', 'Concrete Pier Normal Map', 'Asphalt Albedo'],
      description: 'Mô hình 3D hoàn chỉnh Cầu Rồng với điêu khắc vảy rồng và vòm thép uốn lượn thời Lý.',
    },
  },
  {
    id: 'landmark_dragon_head',
    name: 'Đầu Rồng Cầu Rồng (Đầu rồng phun lửa & nước)',
    category: 'landmark',
    status: 'active_procedural_pbr',
    currentRepresentation: 'Mô hình điêu khắc đầu rồng 3D có hàm trên/dưới mở, sừng rồng, mắt ngọc phát sáng',
    recommendedSpec: {
      dimensions: '6.5m x 4.0m x 5.2m',
      targetTriangles: '5,000 - 12,000 tris',
      textureMaps: ['Gold Metalness 0.9', 'Ruby Eye Emissive 1.0', 'Normal Detail'],
      description: 'Đầu rồng biểu tượng ở bờ Đông Cầu Rồng với miệng mở sẵn sàng hiệu ứng phun lửa.',
    },
  },
  {
    id: 'landmark_non_nuoc_statues',
    name: 'Cụm tượng điêu khắc đá Non Nước Ngũ Hành Sơn',
    category: 'landmark',
    status: 'active_procedural_pbr',
    currentRepresentation: 'Tượng cẩm thạch trắng torus-knot nghệ thuật trên bệ đá granite',
    recommendedSpec: {
      dimensions: '2.5m x 2.5m x 4.0m',
      targetTriangles: '3,000 - 8,000 tris',
      textureMaps: ['White Marble PBR Roughness 0.15', 'Subsurface Scattering'],
      description: 'Các tác phẩm điêu khắc nghệ thuật đá tự nhiên dọc công viên bờ sông Bạch Đằng.',
    },
  },

  // --- 2. BUILDINGS & COMMERCIAL SHOPHOUSES ---
  {
    id: 'building_bach_dang_cafe',
    name: 'Dãy nhà phố shophouse Cà phê & Khách sạn Bạch Đằng',
    category: 'building',
    status: 'active_procedural_pbr',
    currentRepresentation: 'Shophouse ống 4-5 tầng, ban công thép, mái ngói đỏ, biển hiệu tiếng Việt, mái hiên',
    recommendedSpec: {
      dimensions: '18m x 18m x 16m',
      targetTriangles: '4,000 - 10,000 tris / căn',
      textureMaps: ['Plaster Wall Albedo', 'Window Glass Metallic', 'Terracotta Tile Normal'],
      description: 'Kiến trúc nhà phố kinh doanh đặc trưng ven sông Hàn với tầng trệt mở phục vụ ăn uống.',
    },
  },
  {
    id: 'building_tran_hung_dao_tower',
    name: 'Tòa cao ốc phức hợp khách sạn hiện đại bờ Đông',
    category: 'building',
    status: 'active_procedural_pbr',
    currentRepresentation: 'Khối tháp cao tầng mặt dựng kính phản chiếu sky-blue + chóp kiến trúc',
    recommendedSpec: {
      dimensions: '24m x 24m x 50m',
      targetTriangles: '3,000 - 7,000 tris',
      textureMaps: ['Architectural Curtain Wall Glass PBR', 'Window Frame Metallic'],
      description: 'Cao ốc khách sạn 4-5 sao nhìn ra toàn cảnh sông Hàn và Cầu Rồng.',
    },
  },

  // --- 3. STREET PROPS & URBAN LIFE ---
  {
    id: 'prop_street_signs',
    name: 'Biển tên đường Đà Nẵng (Đường Bạch Đằng / Trần Hưng Đạo)',
    category: 'street_prop',
    status: 'active_procedural_pbr',
    currentRepresentation: 'Cột thép sơn xám + biển chữ nhật xanh lam viền trắng chuẩn đô thị Việt Nam',
    recommendedSpec: {
      dimensions: '0.9m x 0.35m x 2.8m',
      targetTriangles: '300 - 800 tris',
      textureMaps: ['Signplate Albedo with Vietnamese Font', 'Galvanized Steel Post'],
      description: 'Biển chỉ dẫn tên đường đặt tại các ngã giao và đầu cầu.',
    },
  },
  {
    id: 'prop_traffic_lights',
    name: 'Cột đèn tín hiệu giao thông 3 màu (Đỏ - Vàng - Xanh)',
    category: 'street_prop',
    status: 'active_procedural_pbr',
    currentRepresentation: 'Cột thép cong vươn qua làn đường + cụm đèn tín hiệu 3 pha phát quang',
    recommendedSpec: {
      dimensions: '1.2m x 0.5m x 5.5m',
      targetTriangles: '800 - 2,000 tris',
      textureMaps: ['Dark Grey Metal', 'Fresnel Emissive Lens'],
      description: 'Đèn giao thông tại nút giao đường gom lên Cầu Rồng và phố Bạch Đằng.',
    },
  },
  {
    id: 'prop_sidewalk_cafe_set',
    name: 'Bộ bàn ghế & dù che quán cà phê vỉa hè Đà Nẵng',
    category: 'street_prop',
    status: 'active_procedural_pbr',
    currentRepresentation: 'Bàn inox tròn, ghế tựa ngoài trời, dù che nắng lớn, cốc cà phê phin, bảng menu',
    recommendedSpec: {
      dimensions: '3.2m x 3.2m x 2.7m',
      targetTriangles: '1,500 - 4,000 tris',
      textureMaps: ['Stainless Steel Brushed PBR', 'Fabric Parasol Canvas', 'Chalkboard'],
      description: 'Không gian văn hóa cà phê vỉa hè quen thuộc của người dân Đà Nẵng bên bờ sông Hàn.',
    },
  },
  {
    id: 'prop_bus_shelter',
    name: 'Nhà chờ xe buýt công cộng Đà Nẵng Danabus',
    category: 'street_prop',
    status: 'active_procedural_pbr',
    currentRepresentation: 'Khung thép sơn vàng/xanh, mái che poly trong suốt, băng ghế chờ, bản đồ tuyến',
    recommendedSpec: {
      dimensions: '4.5m x 1.8m x 2.6m',
      targetTriangles: '1,200 - 3,500 tris',
      textureMaps: ['Painted Steel PBR', 'Glass Roof Translucent', 'Poster Board'],
      description: 'Trạm dừng xe buýt công cộng dọc theo tuyến đường Bạch Đằng.',
    },
  },
  {
    id: 'prop_fire_hydrant_and_bins',
    name: 'Trụ cứu hỏa đô thị màu đỏ & thùng rác phân loại 2 ngăn',
    category: 'street_prop',
    status: 'active_procedural_pbr',
    currentRepresentation: 'Trụ nước PBR đúc kim loại sơn đỏ + thùng rác công cộng xanh lá / cam',
    recommendedSpec: {
      dimensions: '0.6m x 0.4m x 0.9m',
      targetTriangles: '500 - 1,200 tris',
      textureMaps: ['Cast Iron Paint Normal', 'Plastic HDPE Roughness'],
      description: 'Các chi tiết đô thị tiêu chuẩn tăng tính chân thực trên vỉa hè.',
    },
  },

  // --- 4. FOLIAGE & NATURE ---
  {
    id: 'foliage_tropical_palms',
    name: 'Rặng dừa / cọ nhiệt đới ven bờ sông Hàn',
    category: 'foliage',
    status: 'active_procedural_pbr',
    currentRepresentation: 'Thân cây cọ uốn lượn có kết cấu đốt thân + tán lá cọ xanh xòe rộng PBR',
    recommendedSpec: {
      dimensions: '4.0m x 4.0m x 7.5m',
      targetTriangles: '1,500 - 3,500 tris',
      textureMaps: ['Bark Normal 1K', 'Palm Frond Alpha/Albedo Double-Sided'],
      description: 'Hàng dừa nhiệt đới đung đưa đón gió biển và gió sông Hàn.',
    },
  },

  // --- 5. VEHICLES & WATERCRAFT ---
  {
    id: 'vehicle_han_river_cruise',
    name: 'Du thuyền du lịch sông Hàn (Sightseeing Cruise Boat)',
    category: 'vehicle',
    status: 'active_procedural_pbr',
    currentRepresentation: 'Thân tàu 2 tầng sơn xanh trắng, cờ đỏ sao vàng trên cột buồm, lan can boong tàu',
    recommendedSpec: {
      dimensions: '14m x 4.8m x 4.5m',
      targetTriangles: '4,000 - 10,000 tris',
      textureMaps: ['Marine Hull Paint PBR', 'Window Tint Glass', 'Vietnamese Flag Fabric'],
      description: 'Thuyền du lịch chở du khách ngắm Cầu Rồng phun lửa về đêm trên sông Hàn.',
    },
  },
];
