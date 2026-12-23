import API_BASE_URL from "../config/api";

function uploadFormData(url, { method, headers, body }) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url);
    xhr.timeout = 60000;

    Object.entries(headers || {}).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        xhr.setRequestHeader(key, String(value));
      }
    });

    xhr.onload = () => {
      let data = null;
      try {
        data = xhr.responseText ? JSON.parse(xhr.responseText) : null;
      } catch {
        data = null;
      }

      if (xhr.status < 200 || xhr.status >= 300) {
        const error = new Error(
          data?.message || `Request failed with status ${xhr.status}.`
        );
        error.status = xhr.status;
        error.data = data;
        reject(error);
        return;
      }

      resolve(data);
    };

    xhr.onerror = () => {
      reject(
        new Error("Unable to reach FoodScan. Check your internet connection.")
      );
    };

    xhr.ontimeout = () => {
      reject(
        new Error("FoodScan took too long to respond. Please try again.")
      );
    };

    xhr.send(body);
  });
}

export async function apiRequest(
  endpoint,
  { method = "GET", body, token, headers = {} } = {}
) {
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;

  const requestHeaders = {
    Accept: "application/json",
    ...headers,
  };

  if (body !== undefined && !isFormData) {
    requestHeaders["Content-Type"] = "application/json";
  }

  if (token) {
    requestHeaders.Authorization = `Bearer ${token}`;
  }

  if (isFormData && typeof XMLHttpRequest !== "undefined") {
    return uploadFormData(`${API_BASE_URL}${endpoint}`, {
      method,
      headers: requestHeaders,
      body,
    });
  }

  let response;

  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method,
      headers: requestHeaders,
      body:
        body === undefined
          ? undefined
          : isFormData
            ? body
            : JSON.stringify(body),
    });
  } catch {
    throw new Error("Unable to reach FoodScan. Check your internet connection.");
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const error = new Error(
      data?.message || `Request failed with status ${response.status}.`
    );
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export function checkApiHealth() {
  return apiRequest("/health");
}
