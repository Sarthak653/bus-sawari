export default function Footer() {
  return (
    <footer className="bg-navy text-white/75 text-sm py-6 px-6 text-center border-t border-white/10">
      <p className="font-heading font-medium text-white mb-1">bus-sawari</p>
      <p>&copy; {new Date().getFullYear()} Bus Sawari. Intercity bus booking across Nepal.</p>
    </footer>
  );
}
