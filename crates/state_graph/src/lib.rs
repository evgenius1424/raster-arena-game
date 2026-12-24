use std::collections::{BTreeSet, HashMap, VecDeque};
use std::fmt::Display;

pub struct StateGraph {
    states: HashMap<String, usize>,
    steps: BTreeSet<(usize, usize)>,
}

impl StateGraph {
    pub fn explore<S>(
        starts: Vec<S>,
        next_states: impl Fn(&S) -> Vec<S>,
        show: impl Fn(&S) -> String,
    ) -> Self {
        let mut graph = Self {
            states: HashMap::new(),
            steps: BTreeSet::new(),
        };
        let mut queue = VecDeque::new();
        let enqueue = |graph: &mut Self, queue: &mut VecDeque<_>, state: S| {
            let known = graph.states.len();
            let id = *graph.states.entry(show(&state)).or_insert(known);
            if id == known {
                queue.push_back((id, state));
            }
            id
        };
        for state in starts {
            enqueue(&mut graph, &mut queue, state);
        }
        while let Some((from, state)) = queue.pop_front() {
            for next in next_states(&state) {
                let to = enqueue(&mut graph, &mut queue, next);
                if to != from {
                    graph.steps.insert((from, to));
                }
            }
        }
        graph
    }

    pub fn size(&self) -> (usize, usize) {
        (self.states.len(), self.steps.len())
    }

    pub fn assert_same_as_tlc(&self, dot: &str) {
        let ours: HashMap<String, usize> = self
            .states
            .iter()
            .map(|(text, id)| (canonical(text), *id))
            .collect();
        assert_eq!(ours.len(), self.states.len(), "two states look the same");
        let (states, steps) = read_dot(dot);
        let id_of = |name: &str| {
            let state = &states[name];
            *ours
                .get(state)
                .unwrap_or_else(|| panic!("only the model reaches {state}"))
        };
        let ids: HashMap<&str, usize> = states.keys().map(|name| (*name, id_of(name))).collect();
        let model: BTreeSet<_> = steps
            .iter()
            .map(|(from, to)| (ids[from], ids[to]))
            .filter(|(from, to)| from != to)
            .collect();
        let text_of = |id| ours.iter().find(|(_, other)| **other == id).unwrap().0;
        let show = |step: &(usize, usize)| format!("{}\n{}", text_of(step.0), text_of(step.1));
        let only_code = self.steps.difference(&model).next().map(show);
        let only_model = model.difference(&self.steps).next().map(show);
        assert_eq!(only_code, None, "a step only the code takes");
        assert_eq!(only_model, None, "a step only the model takes");
        assert_eq!(ids.len(), self.states.len(), "states only the code reaches");
    }
}

pub fn tuple<T: Display>(items: impl IntoIterator<Item = T>) -> String {
    format!("<<{}>>", joined(items))
}

pub fn set<T: Display>(items: impl IntoIterator<Item = T>) -> String {
    format!("{{{}}}", joined(items))
}

pub fn record<const N: usize>(fields: [(&str, String); N]) -> String {
    let fields = fields.map(|(name, value)| format!("{name}|->{value}"));
    format!("[{}]", joined(fields))
}

pub fn flag(on: bool) -> String {
    on.to_string().to_uppercase()
}

fn joined<T: Display>(items: impl IntoIterator<Item = T>) -> String {
    let items: Vec<_> = items.into_iter().map(|item| item.to_string()).collect();
    items.join(",")
}

type Dot<'a> = (HashMap<&'a str, String>, Vec<(&'a str, &'a str)>);

fn read_dot(dot: &str) -> Dot<'_> {
    let mut states = HashMap::new();
    let mut steps = Vec::new();
    for line in dot.lines() {
        let Some((head, rest)) = line.split_once(" [label=\"") else {
            continue;
        };
        if let Some(step) = head.split_once(" -> ") {
            steps.push(step);
        } else if let Some(end) = rest.rfind("\"]").or_else(|| rest.rfind("\",style")) {
            let text = rest[..end].replace("\\\\", "\\").replace("\\n", "\n");
            states.insert(
                head,
                canonical(&read_variables(&text.replace("\\\"", "\""))),
            );
        }
    }
    (states, steps)
}

fn read_variables(label: &str) -> String {
    let mut fields: Vec<String> = Vec::new();
    for line in label.lines() {
        match line.strip_prefix("/\\ ") {
            Some(variable) => fields.push(variable.replacen(" = ", "|->", 1)),
            None => match fields.last_mut() {
                Some(field) => field.push_str(line),
                None => fields.push(line.split_once(" = ").map_or(line, |m| m.1).to_string()),
            },
        }
    }
    if fields.iter().any(|field| field.starts_with('[')) {
        return fields.concat();
    }
    format!("[{}]", fields.join(","))
}

fn canonical(text: &str) -> String {
    let text: String = text.split_whitespace().collect();
    let (value, rest) = read_value(&text);
    assert_eq!(rest, "", "unread TLA+ value");
    value
}

fn read_value(text: &str) -> (String, &str) {
    for (open, close, sorted) in [("<<", ">>", false), ("[", "]", true), ("{", "}", true)] {
        let Some(mut rest) = text.strip_prefix(open) else {
            continue;
        };
        let mut items = Vec::new();
        while !rest.starts_with(close) {
            rest = rest.strip_prefix(',').unwrap_or(rest);
            let (name, value_at) = match rest.split_once("|->") {
                Some((name, after)) if name.chars().all(char::is_alphanumeric) => {
                    (format!("{name}|->"), after)
                }
                _ => (String::new(), rest),
            };
            let (value, after) = read_value(value_at);
            items.push(name + &value);
            rest = after;
        }
        if sorted {
            items.sort();
        }
        return (
            format!("{open}{}{close}", items.join(",")),
            &rest[close.len()..],
        );
    }
    let end = text.find([',', '>', ']', '}']).unwrap_or(text.len());
    (text[..end].to_string(), &text[end..])
}

#[cfg(test)]
mod tests {
    use super::*;

    const DOT: &str = r#"strict digraph DiskGraph {
1 [label="/\\ n = 0\n/\\ box = {[b |-> 2, a |-> <<>>],\n  [a |-> <<1>>, b |-> 1]}",style = filled]
-2 [label="/\\ n = 1\n/\\ box = {}"];
1 -> -2 [label="Empty",color="black"];
-2 -> -2 [label="Empty",color="black"];
"#;

    fn show(n: &u8) -> String {
        let items = [
            record([("a", tuple([1])), ("b", 1.to_string())]),
            record([("a", tuple::<u8>([])), ("b", 2.to_string())]),
        ];
        let shown = items.into_iter().filter(|_| *n == 0);
        record([("box", set(shown)), ("n", n.to_string())])
    }

    fn explore(last: u8) -> StateGraph {
        StateGraph::explore(vec![0], |n| vec![(n + 1).min(last)], show)
    }

    #[test]
    fn the_same_graph_is_recognised_in_any_order() {
        assert_eq!(explore(1).size(), (2, 1));
        explore(1).assert_same_as_tlc(DOT);
    }

    #[test]
    #[should_panic(expected = "a step only the code takes")]
    fn an_extra_step_is_reported() {
        explore(2).assert_same_as_tlc(DOT);
    }

    #[test]
    #[should_panic(expected = "only the model reaches")]
    fn a_missing_state_is_reported() {
        explore(0).assert_same_as_tlc(DOT);
    }
}
