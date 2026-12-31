export const url = {
  home: "/",
  products: "/products",
  productDetail: (productId: number) => `/product_details/${productId}`,
  cart: "/view_cart",
  login: "/login",
  checkout: "/checkout",
  payment: "/payment",
  contactUs: "/contact_us",
  deleteAccount: "/delete_account",
} as const;

export const urlPattern = {
  orderPlaced: /\/payment_done\/\d+/,
} as const;
