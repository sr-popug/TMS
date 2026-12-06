export default function Footer() {
  return (
    <footer className='mt-10 py-3 px-2 border-t border-ghost text-ghost'>
      <div className='max-w-350 mx-auto flex justify-center items-center gap-2'>
        <p>TMS {new Date().getFullYear()} © All Rights Reserved</p>
      </div>
    </footer>
  );
}
