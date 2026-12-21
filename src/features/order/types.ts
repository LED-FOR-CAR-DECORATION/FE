import type { CartItem } from "@/features/cart/types";
import type { AuthUser } from "@/features/auth/types";

export type OrderStatus =
  | "PENDING_PAYMENT"
  | "PROCESSING"
  | "PARTIALLY_FULFILLED"
  | "SHIPPING"
  | "DELIVERED"
  | "COMPLETED"
  | "DELIVERY_FAILED"
  | "REFUND"
  | "REFUNDED"
  | "CANCELED"
  | "PendingPayment"
  | "Preparing"
  | "HandedOver"
  | "Shipping"
  | "Delivered"
  | "Completed"
  | "Cancelled"
  | "Pending"
  | "Confirmed";
export type OrderType = "PHYSICAL" | "MIXED" | "DIGITAL" | "BUNDLE" | "SUBSCRIPTION";
export type OrderKind = "PHYSICAL" | "MIXED" | "DIGITAL";
export type PaymentStatus = "Pending" | "Paid" | "Failed" | "Cancelled";
export type DeliveryStatus = "Created" | "Picked up" | "In transit" | "Out for delivery" | "Delivered" | "Exception";

export interface OrderAddressSnapshot {
  fullName: string;
  phoneNumber: string;
  fullAddress: string;
}

export interface MockOrder {
  id: string;
  orderType?: OrderType;
  customer: Pick<AuthUser, "userId" | "email" | "fullName">;
  items: CartItem[];
  subtotal: number;
  shipping: number;
  total: number;
  address: OrderAddressSnapshot;
  paymentMethod: string;
  paymentStatus: PaymentStatus;
  paymentCode?: string;
  qrCodeUrl?: string;
  bankAccount?: string;
  bankName?: string;
  bankReferenceCode?: string;
  expiresAt?: string;
  paidAt?: string;
  status: OrderStatus;
  createdAt: string;
  service: string;
  delivery?: {
    provider: "AHAMOVE" | string;
    orderId: string;
    status: DeliveryStatus;
    rawStatus?: string;
    trackingUrl?: string;
    carrierFee?: number;
    failureReason?: string;
    attemptCount?: number;
    maxAttempts?: number;
    latitude?: number;
    longitude?: number;
    createdAt: string;
    expectedAt: string;
  };
}