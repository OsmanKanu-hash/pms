// The card that wraps each page: an icon, a title and the page content.
// `icon` is a lucide-react component, e.g. <Module title="Eggs" icon={Egg}>.
export default function Module({ title, icon: Icon, children }) {
  return (
    <section className="module">
      <header>
        {Icon && <Icon size={22} aria-hidden="true" />}
        <h2>{title}</h2>
      </header>
      {children}
    </section>
  );
}
