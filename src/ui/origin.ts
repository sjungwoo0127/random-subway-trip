import type { Line, Stop } from '../domain/types';

/** 출발역을 고르는 칸을 채운다. 노선을 고르면 그 노선의 역이 나오고, 둘 다 골라야 출발할 수 있다. */
export function setUpOrigin(form: HTMLFormElement, lines: Line[], leave: (stop: Stop) => void): void {
  const line = form.querySelector<HTMLSelectElement>('[name=line]')!;
  const station = form.querySelector<HTMLSelectElement>('[name=station]')!;
  const go = form.querySelector('button')!;
  const chosen = () => lines[Number(line.value)]!;

  fill(line, '노선', lines);
  fill(station, '역', []);
  line.addEventListener('change', () => fill(station, '역', chosen().stations));
  form.addEventListener('change', () => (go.disabled = !form.checkValidity()));
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    leave({ line: chosen(), station: Number(station.value) });
  });
}

function fill(select: HTMLSelectElement, hint: string, options: { name: string }[]): void {
  const first = new Option(hint, '', true, true);
  first.disabled = true;
  select.replaceChildren(first, ...options.map(({ name }, i) => new Option(name, String(i))));
}
