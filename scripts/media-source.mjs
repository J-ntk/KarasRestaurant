// Photos and video already published on the old Framer site (karasrestaurant.store).
// They stay on Framer's CDN until `npm run import-media` copies them into Supabase Storage.
const F = 'https://framerusercontent.com/images/';
export const LOGO = F + 'kkpInAo0SQ9xwkl3xdwQjjpzdQ.png';
export const HERO_PHOTO = F + 'wR94xdmt3fokGFQD2SNcSdb14.jpg';
export const ABOUT_PHOTO = F + 'z72BJrAXAtYeuxHrJSW40taw7U.jpg';
export const HERO_VIDEO = 'https://framerusercontent.com/assets/9GkS1eL7IYiBrUDm89HSzK7mv8.mp4';
export const GALLERY = [
  'eL2tPTyyDgqO4uzPBcP33JVoFvA','r1TAkRDqc86bXnsOp118z93PUs','hL6M3ILEIo1My4nfp8OM84gF8','c5S6RGlrPh9VsHOIJU03weWPnA','5GaEn59nV47heJ7XiHnadFH1uu4','7MjkYdFxg24O9XCX70ohyVGhk8','r30bhE89HerpIFDyv6oKZj11Q','e2eJwT9aMAOliyh0gaWR2HJkpM','y7V4cBRSZUtXIyi8qQzVj6M4HZQ','b0e46Mhl8nvIwnVIkAmRty5Akc','2yupUym3fFM4peBKenqn5V5K3Y4','Paipk4ePFkT7TBqaBcAOleVAVQ','wM5dKzJOrEqLHCxrhXDcAPOw','JQBdCN3YGZjbqDEfyQhs04ljFQs','feIZvAyouLPKgSG03Misecwuf9U','hJCSsGzNMdnwcleWTPzPe3lJU3M','nLT9EDJyN8iJMHTYeqRyAtYOpQ','dM2gM8gDbYZ21iP1HZ3bDimD0Cw','2hN3phuSMRfSwUuXbWIyrNXQM8','bJjFtY4fnSF0fKWfFqYArF9o','QC3IfxM9TtemnjILldSEYBFQ6A','UffTDqV6jYIOMMoJEQAmMaPdYY','9pY5fEGBHPWT3FfKkX9eBTkjo','lgnAsdg28l2z4XmqmzNvuWN1A','iazQ7kJDkdjBlBaK4pB8oAIGE','IhfheKG93fgnN1zKB4EWfZM0SYg','l8kYYApnVJmhPIhDRQYpXXohos','WsdOBBYL6WzmsyzVCQbJmpG7Sc','qREcgkuJ6JfKS4cAfMSFJCaDuSU','yFRxmziT4hB3MS0z3sQ3GRFcbyo','Jw1m5YFO3OPc56efj3xuI7nwOY','jpaEkKBbHZAY9QArQ9vwXOIBWI','VOdW5ERQ5cJfsYD8E1gJ1WNyNt4','ouVbSFrJYNvZ9pv22pziAfacWgA','cmLfDbJjLSTJACYGNy6Izvaudrc','CsZAcYY25UHQ1XEtldjNeeRs9QI','exbRTaiM3AlJICrf6ShCDfLI1eE','JPqb2WFbNUTgBsdOcvBOvKBj4','d3GlumE3wvn3zm2QkT7DoOJBE','sl4ifJ4nfoDEPVMVHeNbt4rdyf8','2lX30UkEdFqM2LX8x4Eq7jbJdP0','K2b7Au940Iscr7dRrVuO790aXbg','VJMZTL2wqjCGGKnOXY7vMjUsws','1opvoZXYcrPSTsDs53lnsUYQoxo',
].map((id) => F + id + '.jpeg');
// The printed menu pages, kept as a "see the printed menu" fallback.
export const MENU_PAGES = {
  'el-en': ['Nyo2Ns18Mfynzsqs7J3Iq2SjSL4','eR2Zodfj9BPokh8532MQnya1m2Y','S5YJFrpu0GckEIWNQ85rpNX7V0','Qr5i2he2Y6QXnwMSK4eI7X3Uuw','r0POM8R9b25omScFpoK53kbQ','JrTbrbPPqyhu4JQiJHJjOgHSyM','TacMq7FGwGkgno0r4ZiPNvG5dSE','KWzk0Ofy6qbdz7cjFdV9VWvKiv4','7Z5wub9z5d8y1cLN5Ta09NNDGFk','KxN1B7ZMLBO5iH06m4PCbf5VaA','QS3QMd8RRBh33PvGo7Wwrs','Hvu8ZGQiU9YAqKTGsbyGgeweEwk','PMOa7yI3kIHqDdpznSXBiS8aX7c'].map((id) => F + id + '.png'),
  'ro-tr': ['QYWJwqnX8c9pQrDBFz22usdc3M','eTxJmwHMLSFGdYvVOsF1widei8','5aPhCNXeP0ogW7QSy7apyxtfFZk','0TyHsh2oO42TOwyzlJ6hVISYdU','wtAu9MtQMoXKSr94SRKwb2YSI6w','u6n3m4wVWuHmEsKVXP0q1NlKk','cVBetduDaT2rLbZrt7qrwgjUD6U','7Ac4DdYonApZykRND6QcP4E','5lfK3Dx9FyW5OAxVTW0pHDqGK5o','YKysc3HwzUIKxiKGNAmiEMfngE'].map((id) => F + id + '.png'),
};
