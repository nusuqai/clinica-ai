/** "+20100… · فرع المعادي" — how a clinic number is named in the campaign UI. */
export function numberLabel(n: {
  phone: string | null;
  branchName?: string | null;
  isPrimary?: boolean;
}): string {
  const phone = n.phone ? `+${n.phone}` : "رقم غير معروف";
  const where = n.branchName ? `فرع ${n.branchName}` : n.isPrimary ? "الرئيسي" : null;
  return where ? `${phone} · ${where}` : phone;
}
