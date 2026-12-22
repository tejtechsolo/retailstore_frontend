"use client";
import { useState } from "react";
import { api, price, Row } from "./data";
type Checkout = new (options: Row) => { open: () => void };
async function checkout() {
  const browser = window as Window & { Razorpay?: Checkout };
  if (!browser.Razorpay)
    await new Promise<void>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve();
      script.onerror = () =>
        reject(Error("Checkout unavailable. Try again later."));
      document.head.append(script);
    });
  if (!browser.Razorpay) throw Error("Unable to load checkout");
  return browser.Razorpay;
}
export function Payment({
  receipt,
  refresh,
}: {
  receipt: Row;
  refresh: (key: string, data: Row) => void;
}) {
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const { key, paid = 0, total, status } = receipt;
  if (paid >= total || ["Returned", "Cancelled"].includes(status)) return null;
  async function start() {
    setBusy(true);
    setMessage("");
    try {
      const Razorpay = await checkout();
      const options = await api("pay/start", { key });
      new Razorpay({
        ...options,
        modal: { ondismiss: () => setBusy(false) },
        handler: async (response: Row) => {
          try {
            refresh(key, await api("pay/verify", { ...response, key }));
          } catch {
            setMessage("Payment unconfirmed. Check tracking before retrying.");
          } finally {
            setBusy(false);
          }
        },
      }).open();
    } catch (err) {
      setBusy(false);
      setMessage((err as Error).message);
    }
  }
  return (
    <div>
      <button disabled={busy} onClick={start}>
        Pay {price(total - paid)} online
      </button>
      {message && <p role="alert">{message}</p>}
    </div>
  );
}
