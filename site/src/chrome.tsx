import { useEffect, useRef, type ReactNode } from "react"
import { Link } from "@tanstack/react-router"
import { Footer } from "../look/footer"
import { Header, type LinkOf } from "../look/header"
import { Mark } from "../look/marks"
import { ThemeButton } from "../look/theme"
import { buttonVariants } from "../look/button"
import { at, door, place, site } from "./pages"
import { Search } from "./search"

/** An address of the site goes by the router. */
const To: LinkOf = ({ to, ...rest }) => <Link to={to as string} activeOptions={{ exact: true }} {...rest} />

/** The bar: the look's header with this site's doors, and at its end the search, the repository and the theme. */
export function Bar({ path }: { path: string }) {
  return (
    <Header brand="MarrowKit" doors={site.doors} here={door(path)} path={path} link={To}>
      <Search />
      <a className={buttonVariants({ variant: "ghost", size: "icon", className: "icon-button" })} href={site.github} aria-label="MarrowKit on GitHub"><Mark name="github" /></a>
      <ThemeButton />
    </Header>
  )
}

/** The pages of the door one is behind, a group after another: the same tree the bar's panel and a phone's sheet are made of. */
function Pages({ path }: { path: string }): ReactNode {
  const here = place(path)?.section
  return here?.groups.map((g) => (
    <section key={g.name} aria-label={g.name}>
      {here.groups.length > 1 && <h2>{g.name}</h2>}
      <ul>
        {g.pages.filter((p) => !p.under).map((p) => (
          <li key={p.path}><Link to={p.path} activeOptions={{ exact: true }} aria-current={path === p.path ? "page" : path === p.path + "/all" || (p.path === "/system" && path === "/packages/native/all") ? "true" : undefined}>{p.title}</Link></li>
        ))}
      </ul>
    </section>
  ))
}

/** The door's pages beside the one shown. It is a list of links and no more, so it needs no script. */
export function Side({ path }: { path: string }) {
  const nav = useRef<HTMLElement>(null)
  // The page shown is in view in its list, which scrolls apart from the page.
  useEffect(() => {
    const [box, a] = [nav.current!, nav.current!.querySelector<HTMLElement>("[aria-current]")]
    if (a && (a.offsetTop < box.scrollTop || a.offsetTop + a.offsetHeight > box.scrollTop + box.clientHeight)) box.scrollTop = a.offsetTop - box.clientHeight / 2
  }, [path])
  return <nav className="side" aria-label="Pages" ref={nav}><Pages path={path} /></nav>
}

/** The service's own pages: what it costs and what one agrees to are said there alone. */
const RELEASE = "https://release.marrowkit.com"

export function Foot({ path }: { path: string }) {
  return (
    <Footer>
      <span>MarrowKit {site.version}, on Blood {site.blood}.</span>
      <span>Page views are counted without cookies.</span>
      <span className="grow" />
      <a href={RELEASE + "/pricing"}>Prices</a>
      <a href={RELEASE + "/terms"}>Terms</a>
      <a href={RELEASE + "/privacy"}>Privacy</a>
      <Link to={"/statistics" as string}>What marrow counts</Link>
      <a href={at("/llms.txt")}>llms.txt</a>
      {path !== "/404" && <a href={at(path === "/" ? "/index" : path) + ".md"}>This page as Markdown</a>}
    </Footer>
  )
}
