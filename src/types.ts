import type { Timestamp } from "firebase/firestore";

/**
 * このファイルはアプリケーション全体で使われる「型」を定義します。
 * 型を定義することで、予期せぬエラーを防ぎ、コードを安全に保ちます。
 */

// 所属の型 (3社固定)
export type Affiliation = 'イージス法律事務所' | 'イージスワークス株式会社' | '株式会社リグロス';

// ログインユーザー情報の型定義
export interface Employee {
  id?: string; 
  uid: string;
  name: string;
  department: string;
  employeeId: string;
  isAdmin?: boolean;
}

// 資産管理・社員名簿の型定義
export interface DirectoryStaff {
  id: string; 
  managementId: string;
  affiliation: Affiliation;
  name: string;
  pcNumber: string;
  userNumber: string;
  mouse: string;
  keyboard: string;
  headset: string;
  seatNumber: string;
  createdAt: Timestamp;
}

// ★★★ ここから追加 ★★★
// 規程・書類の型定義 (Firestoreにテキストとして保存)
export interface CompanyDocument {
  id: string;
  title: string;
  content: string;
  createdAt: Timestamp;
}
// ★★★ ここまで追加 ★★★

// タスクの型定義
export interface Task {
  id: string;
  userId: string;
  text: string;
  isCompleted: boolean;
  createdAt: Timestamp;
}

// ニュースの型定義
export interface News {
  id: string;
  title: string;
  content: string;
  author: string;
  createdAt: Timestamp;
  linkURL?: string;
}

// FAQの型定義
export interface FAQ {
  id: string;
  question: string;
  answer: string;
  createdAt: Timestamp;
}

// 申請タイプの型定義
export interface ApplicationType {
  id: string;
  title: string;
  description: string;
  deadline: Timestamp;
  createdAt: Timestamp;
}

// 申請情報の型定義
export interface Submission {
  id: string;
  typeId: string;
  typeTitle: string;
  userId: string;
  userName: string;
  userAffiliation: Affiliation;
  startDate: string;
  endDate: string;
  reason: string;
  status: '申請中' | '承認' | '却下';
  submittedAt: Timestamp;
}

