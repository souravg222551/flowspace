export default function Alert({ children }) {
  if (!children) return null;
  return <p role="alert" className="rounded-md border-l-4 border-danger bg-[#fdeceb] px-4 py-3 text-danger">{children}</p>;
}
