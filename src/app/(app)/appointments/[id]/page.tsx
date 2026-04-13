import { redirect } from "next/navigation";

// Redirect to the appointments list — appointments are managed via the list page dialogs
export default function AppointmentDetailPage() {
  redirect("/appointments");
}
