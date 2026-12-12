import { Check } from "lucide-react";
import { toast } from "react-hot-toast";

export function showAdminSuccessToast(message: string) {
  toast.success(message, {
    duration: 3000,
    icon: <Check aria-hidden="true" className="h-4 w-4 text-emerald-600" />,
    style: {
      maxWidth: 360,
      border: "1px solid #d1fae5",
      borderRadius: 12,
      background: "#fff",
      color: "#0f172a",
      padding: "10px 14px",
      fontSize: 13,
    },
  });
}
