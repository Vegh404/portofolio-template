# Portofolio template

A portfolio site drawn as a black-and-white manga: ink, screentone, slanted panels and one shade of red. It runs [hwasalty.com](https://hwasalty.com), the site of Yono Nugroho, and you are welcome to use it for yours.

Built with [Next.js](https://nextjs.org) and plain CSS. The public pages are generated at build time. A private `/admin` area shows how your apps and your server are doing.

## Run it

Press **Use this template** on GitHub, or fork the repository, and clone your copy.

You need Node.js 24 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:3000. For production, use `npm run build` and `npm start`, or run it in a container as described in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Admin area

Create your account, then sign in at `/admin` with the password it prints:

```bash
npm run admin -- <username>
```

Every project with a `url` is checked once a minute, together with the site itself. If an app has an address that also tests its database, set it as `healthUrl` and that one is checked instead. To see CPU, memory, disk and containers too, install the [server agent](agent/README.md). Accounts and history are stored in the `data` folder.

## Make it yours

| To change | Edit |
| --- | --- |
| Name, intro, skills, social links, time zone | `src/content/site.ts` |
| Projects | `src/content/projects.ts` |
| Illustrations | `src/assets/` |
| Link preview image and icon | `src/app/opengraph-image.png`, `src/app/icon.svg` |
| Colors and layout | `src/app/globals.css` |

Each entry in `projects.ts` gets its own panel and its own page. Social links with an empty `url` stay hidden, and so does `discord` when it is empty.

## License

The code is under the [MIT license](LICENSE). The portraits and illustrations in `src/assets/`, `src/app/opengraph-image.png`, and the personal texts in `src/content/` are not: please replace them with your own before you publish your site.
