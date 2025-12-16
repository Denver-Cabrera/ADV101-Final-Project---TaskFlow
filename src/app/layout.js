import "../styles/globals.css";

export const metadata = {
  title: "TaskFlow",
  description: "A task management application",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <main>{children}</main>
      </body>
    </html>
  );
}
