import type { Metadata } from 'next';
import { getSiteData } from '@/lib/data';
import type { Lang } from '@/lib/types';
import { Footer } from '@/components/site/Footer';

export const revalidate = 3600;

type Doc = { title: string; updated: string; back: string; sections: [string, string[]][] };

const EN: Doc = {
  title: 'Privacy', updated: 'Last updated: December 2026', back: 'Back to the home page',
  sections: [
    ['Who we are', ['Karas Restaurant, New Port, Limenas, Thassos, Greece. For any question about your data, call or message us on WhatsApp at {phone}.']],
    ['What we collect when you request a table', [
      'Your name, phone number, the date, time, number of guests, the table you picked, your note and the language of the site.',
      'We use these only to answer and manage your booking, and to contact you about it. We do not sell them or use them for advertising.',
    ]],
    ['WhatsApp', ['Your request is sent to us on WhatsApp, and we confirm there. WhatsApp is run by Meta under its own privacy policy.']],
    ['Where it is kept', ['Booking details are stored in our booking system with our hosting providers, Vercel (website) and Neon (database). We keep them only as long as we need them for the booking and our records. You can ask us to delete yours at any time.']],
    ['Cookies and statistics', [
      'The site remembers your language with one small cookie and remembers that you have already seen the live music message on your device. There are no advertising or tracking cookies.',
      'We count visits with Vercel Web Analytics, which works without cookies and does not identify you.',
    ]],
    ['Google', ['Guest reviews and their profile pictures may be shown from Google. Your browser then loads them from Google, which can see your IP address. Directions open Google Maps only when you tap them.']],
    ['Your rights', ['You can ask to see, correct or delete your data, or object to how we use it. If you are not happy with our answer, you can complain to the Hellenic Data Protection Authority (www.dpa.gr).']],
  ],
};

const EL: Doc = {
  title: 'Απόρρητο', updated: 'Τελευταία ενημέρωση: Δεκέμβριος 2026', back: 'Επιστροφή στην αρχική',
  sections: [
    ['Ποιοι είμαστε', ['Εστιατόριο Karas, Νέο Λιμάνι, Λιμένας Θάσου. Για οποιαδήποτε ερώτηση για τα δεδομένα σας, καλέστε μας ή στείλτε μήνυμα στο WhatsApp στο {phone}.']],
    ['Τι συλλέγουμε όταν ζητάτε τραπέζι', [
      'Το όνομά σας, το τηλέφωνο, την ημερομηνία, την ώρα, τον αριθμό ατόμων, το τραπέζι που διαλέξατε, τη σημείωσή σας και τη γλώσσα της σελίδας.',
      'Τα χρησιμοποιούμε μόνο για να απαντήσουμε και να διαχειριστούμε την κράτησή σας και να επικοινωνήσουμε μαζί σας γι’ αυτήν. Δεν τα πουλάμε και δεν τα χρησιμοποιούμε για διαφήμιση.',
    ]],
    ['WhatsApp', ['Το αίτημά σας μάς έρχεται στο WhatsApp και επιβεβαιώνουμε εκεί. Το WhatsApp ανήκει στη Meta και ισχύει η δική της πολιτική απορρήτου.']],
    ['Πού φυλάσσονται', ['Τα στοιχεία της κράτησης αποθηκεύονται στο σύστημα κρατήσεών μας, στους παρόχους φιλοξενίας Vercel (σελίδα) και Neon (βάση δεδομένων). Τα κρατάμε μόνο όσο χρειάζεται για την κράτηση και τα αρχεία μας. Μπορείτε να ζητήσετε διαγραφή οποιαδήποτε στιγμή.']],
    ['Cookies και στατιστικά', [
      'Η σελίδα θυμάται τη γλώσσα σας με ένα μικρό cookie και θυμάται στη συσκευή σας ότι είδατε ήδη το μήνυμα για τη ζωντανή μουσική. Δεν υπάρχουν cookies διαφήμισης ή παρακολούθησης.',
      'Μετράμε τις επισκέψεις με το Vercel Web Analytics, που λειτουργεί χωρίς cookies και δεν σας ταυτοποιεί.',
    ]],
    ['Google', ['Κριτικές πελατών και οι φωτογραφίες προφίλ τους μπορεί να εμφανίζονται από το Google. Τότε ο browser σας τις φορτώνει από το Google, που μπορεί να δει τη διεύθυνση IP σας. Οι οδηγίες ανοίγουν το Google Maps μόνο όταν τις πατήσετε.']],
    ['Τα δικαιώματά σας', ['Μπορείτε να ζητήσετε να δείτε, να διορθώσετε ή να διαγράψετε τα δεδομένα σας ή να αντιταχθείτε στη χρήση τους. Αν δεν μείνετε ικανοποιημένοι, μπορείτε να απευθυνθείτε στην Αρχή Προστασίας Δεδομένων Προσωπικού Χαρακτήρα (www.dpa.gr).']],
  ],
};

const doc = (lang: Lang) => (lang === 'el' ? EL : EN);

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  return { title: `${doc(lang as Lang).title} · Karas Restaurant`, robots: { index: true, follow: true }, alternates: { canonical: `/${lang}/privacy` } };
}

export default async function Privacy({ params }: { params: Promise<{ lang: string }> }) {
  const lang = (await params).lang as Lang;
  const data = await getSiteData();
  const d = doc(lang);
  const phone = data.settings.contact.phone;
  return (
    <>
      <main className="wrap legal">
        <a className="btn btn-ghost" href={`/${lang}`}>{d.back}</a>
        <h1>{d.title}</h1>
        <p className="muted">{d.updated}</p>
        {d.sections.map(([h, ps]) => (
          <section key={h}>
            <h2>{h}</h2>
            {ps.map((p) => <p key={p}>{p.replace('{phone}', phone)}</p>)}
          </section>
        ))}
      </main>
      <Footer lang={lang} s={data.settings} logo="/logo.png" />
    </>
  );
}
