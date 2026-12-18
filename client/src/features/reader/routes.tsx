import BooksPage from "./BooksPage";
import ReaderPage from "./ReaderPage";

export default [
  { path: "/reader", element: <BooksPage />, protected: true },
  { path: "/reader/:id", element: <ReaderPage />, protected: true },
];
