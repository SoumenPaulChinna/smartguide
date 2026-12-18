import QuizListPage from "./QuizListPage";
import QuizPage from "./QuizPage";

export default [
  { path: "/quizzes", element: <QuizListPage />, protected: true },
  { path: "/quizzes/:id", element: <QuizPage />, protected: true },
];
