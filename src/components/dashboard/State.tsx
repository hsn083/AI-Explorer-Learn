export function LoadingBox() {
  return <div className="bg-white rounded-2xl border border-slate-100 p-8 text-center text-slate-500">Loading...</div>;
}

export function ErrorBox({ message }: { message: string }) {
  return <div className="bg-red-50 border border-red-100 text-red-700 rounded-2xl p-6 text-sm">{message}</div>;
}

export function EmptyBox({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-8 text-center">
      <p className="font-semibold text-text">{title}</p>
      {hint && <p className="text-slate-500 text-sm mt-1">{hint}</p>}
    </div>
  );
}
