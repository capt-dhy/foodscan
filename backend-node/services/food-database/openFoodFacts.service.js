
import axios from "axios";

const openFoodFactsAPI = axios.create({
  baseURL: "https://world.openfoodfacts.org/api/v2",
  timeout: 15000,
  headers: {
    "User-Agent": "FoodScan/1.0"
  }
});

// Get product by barcode
export const getProductByBarcode = async (barcode) => {
  const response = await openFoodFactsAPI.get(
    `/product/${encodeURIComponent(barcode)}.json`,
    {
      params: {
        fields: "code,product_name,brands,image_url,ingredients_text,nutriments,categories,allergens"
      }
    }
  );

  if (response.data.status !== 1) {
    return null;
  }

  return response.data.product;
};

// Search products by name
export const searchProducts = async (query, page = 1, pageSize = 20) => {
  const response = await axios.get(
    "https://world.openfoodfacts.org/cgi/search.pl",
    {
      timeout: 15000,
      headers: {
        "User-Agent": "FoodScan/1.0"
      },
      params: {
        search_terms: query,
        search_simple: 1,
        action: "process",
        json: 1,
        page,
        page_size: pageSize,
        fields: "code,product_name,brands,image_url,nutriments"
      }
    }
  );

  return {
    count: response.data.count || 0,
    products: response.data.products || []
  };
};

