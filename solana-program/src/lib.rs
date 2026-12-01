use solana_program::{
    account_info::AccountInfo,
    entrypoint,
    entrypoint::ProgramResult,
    msg,
    pubkey::Pubkey,
};

entrypoint!(process_instruction);

pub fn process_instruction(
    _program_id: &Pubkey,
    _accounts: &[AccountInfo],
    instruction_data: &[u8],
) -> ProgramResult {
    let texto: &str = core::str::from_utf8(instruction_data).unwrap_or("Sesion Fysium");
    msg!("Fysium Traumatologia - Registro On-Chain verificado: {}", texto);
    Ok(())
}
