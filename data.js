window.TASK_INPUT = {
  "order": {
    "甲货": 6,
    "乙货": 5
  },
  "time": "15:59",
  "tieBreak": [
    "东库",
    "西库"
  ],
  "warehouses": [
    {
      "name": "东库",
      "until": "16:00",
      "feeYuan": 8,
      "stock": {
        "甲货": 6,
        "乙货": 2
      }
    },
    {
      "name": "西库",
      "until": "18:00",
      "feeYuan": 6,
      "stock": {
        "甲货": 4,
        "乙货": 5
      }
    }
  ],
  "maxParcelsPerWarehouse": 1,
  "example": {
    "reference": "XS-0427",
    "destination": "溪石小铺 · 河畔店",
    "products": [
      "柑橘汁",
      "青梨汁"
    ]
  }
};
