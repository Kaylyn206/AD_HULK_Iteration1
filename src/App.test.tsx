// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import App from "./App";
import { SessionProvider } from "./auth/SessionContext";
import { SESSION_STORAGE_KEY } from "./auth/session";
import { ThemeProvider } from "./theme";

const WAIT = { timeout: 3000 };

function renderApp() {
  return render(
    <ThemeProvider>
      <SessionProvider>
        <App />
      </SessionProvider>
    </ThemeProvider>,
  );
}

async function signIn(
  role: "Student" | "Lecturer" | "Administrator",
  id: string,
  remember = false,
) {
  fireEvent.click(screen.getByRole("button", { name: role }));
  const idLabel = role === "Student" ? "Student ID" : role === "Lecturer" ? "Staff ID" : "Admin ID";
  fireEvent.change(screen.getByLabelText(idLabel), { target: { value: id } });
  if (remember) fireEvent.click(screen.getByLabelText("Remember me"));
  fireEvent.click(screen.getByRole("button", { name: /Enter Demo/ }));
}

function mainNavigation() {
  return within(screen.getByRole("navigation", { name: "Main navigation" }));
}

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
});

afterEach(() => cleanup());

describe("demo login", () => {
  it("rejects an unknown demo ID instead of signing in as someone else", async () => {
    renderApp();
    await signIn("Student", "X999");
    expect(await screen.findByText(/is not a demo Student account/, {}, WAIT)).toBeTruthy();
    expect(screen.queryByText("My Timetable")).toBeNull();
  });

  it("rejects an ID that belongs to another role", async () => {
    renderApp();
    await signIn("Student", "L001");
    expect(await screen.findByText(/“L001” is not a demo Student account/, {}, WAIT)).toBeTruthy();
  });

  it("requires an ID in Demo Mode", () => {
    renderApp();
    fireEvent.click(screen.getByRole("button", { name: /Enter Demo/ }));
    expect(screen.getByText("Enter a demo Student ID.")).toBeTruthy();
  });

  it("keeps live login disabled and never accepts credentials", async () => {
    renderApp();
    fireEvent.click(screen.getByLabelText(/Demo Mode/));
    fireEvent.change(screen.getByLabelText("Student ID"), { target: { value: "A23CS0123" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "secret" } });
    fireEvent.click(screen.getByRole("button", { name: /Sign in securely/ }));
    expect(
      await screen.findByText(/Live TTMS authentication is currently unavailable/),
    ).toBeTruthy();
    expect(window.sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });
});

describe("role-specific dashboards", () => {
  it("signs a student in to their own timetable without room access", async () => {
    renderApp();
    await signIn("Student", "a23cs0123");
    expect(await screen.findByRole("heading", { name: "My Timetable" }, WAIT)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Open profile" }).textContent).toBe("A");
    expect(mainNavigation().queryByRole("button", { name: "Rooms" })).toBeNull();
    expect(screen.getByRole("button", { name: "Timetable alerts: none" })).toBeTruthy();
  });

  it("shows administrators faculty analytics with lecturer load and no week filter", async () => {
    renderApp();
    await signIn("Administrator", "ADM001");
    await screen.findByRole("heading", { name: "Faculty Timetable" }, WAIT);
    fireEvent.click(mainNavigation().getByRole("button", { name: "Analytics" }));

    expect(
      await screen.findByRole("heading", { name: "Lecturer Teaching Load" }, WAIT),
    ).toBeTruthy();
    expect(screen.getByText("Busiest Faculty Day")).toBeTruthy();
    expect(screen.queryByText("Free-Time Analysis")).toBeNull();
    expect(screen.queryByText("Academic Week")).toBeNull();
    expect(screen.getByText("Dr. Nur Aisyah")).toBeTruthy();
  });

  it("filters student analytics by course", async () => {
    renderApp();
    await signIn("Student", "A23CS0123");
    await screen.findByRole("heading", { name: "My Timetable" }, WAIT);
    fireEvent.click(mainNavigation().getByRole("button", { name: "Analytics" }));
    await screen.findByRole("heading", { name: "Free-Time Analysis" }, WAIT);

    const total = () => screen.getByText("Total Classes per Week").nextElementSibling?.textContent;
    const allCourses = Number(total());
    fireEvent.change(screen.getByLabelText("Course"), { target: { value: "SECD2523" } });
    await screen.findByRole("heading", { name: "Free-Time Analysis" }, WAIT);
    expect(Number(total())).toBe(2);
    expect(allCourses).toBeGreaterThan(2);
  });

  it("lets a lecturer check rooms against an assigned session", async () => {
    renderApp();
    await signIn("Lecturer", "L001");
    await screen.findByRole("heading", { name: "My Teaching Timetable" }, WAIT);
    fireEvent.click(mainNavigation().getByRole("button", { name: "Rooms" }));
    expect(await screen.findByText("Assigned Teaching Session")).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Room Occupancy" })).toBeNull();
  });
});

describe("session handling", () => {
  it("remembers a demo session across a reload when asked, then clears it on logout", async () => {
    const first = renderApp();
    await signIn("Lecturer", "L002", true);
    await screen.findByRole("heading", { name: "My Teaching Timetable" }, WAIT);
    expect(window.localStorage.getItem(SESSION_STORAGE_KEY)).toContain("L002");
    first.unmount();

    renderApp();
    expect(screen.getByRole("heading", { name: "My Teaching Timetable" })).toBeTruthy();
    await act(async () => {
      fireEvent.click(mainNavigation().getByRole("button", { name: "Logout" }));
    });
    expect(screen.getByRole("heading", { name: "Welcome back" })).toBeTruthy();
    expect(window.localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });
});
